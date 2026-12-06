import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { Emitter } from './Emitter.js';
import { Obstacle } from './Obstacle.js';
import { Specimen } from './Specimen.js';
import { ScoringEngine } from './ScoringEngine.js';
import { computeSpatialCancellationPercent } from './SpatialWaveMath.js';

/**
 * Deterministic fixed-timestep 2D spatial interferometer simulation controller.
 * Manages emitters, 2D obstacles, botanical specimens, Undo history, Submit validation,
 * move limits, countdown timers, and win/loss evaluation.
 */
export class SimulationEngine {
  constructor(levelConfig, eventBus = null) {
    this.levelConfig = levelConfig;
    this.eventBus = eventBus;

    this.emitters = (levelConfig.emitters || []).map((cfg) => new Emitter(cfg));
    this.obstacles = (levelConfig.obstacles || []).map((cfg) => new Obstacle(cfg));
    const specimenConfigs = levelConfig.specimens || levelConfig.payloads || [];
    this.specimens = specimenConfigs.map((cfg) => new Specimen(cfg));
    this.payloads = this.specimens; // Alias kept for clean interoperability

    this.timeLimit = levelConfig.timeLimit ?? null;
    this.moveLimit = levelConfig.moveLimit ?? null;
    this.parTime = levelConfig.parTime ?? 28;
    this.parMoves = levelConfig.parMoves ?? 6;

    this.simTime = 0;
    this.elapsedTime = 0;
    this.moves = 0;
    this.status = 'running'; // 'running' | 'paused' | 'won' | 'lost'
    this.failureReason = null;
    this.cancellationPercent = 0;
    this.disturbancePercent = 100;
    this.liveScore = 0;
    this._accumulator = 0;
    this._lastMovedKey = null;
    this._wasHighCancel = false;
    this._undoStack = [];
    this._gestureStartSnapshot = null;
  }

  getPlayerEmitters() {
    return this.emitters.filter((em) => !em.isDisturbance);
  }

  canUndo() {
    return this._undoStack.length > 0 && this.status === 'running';
  }

  _captureEmitterSnapshots() {
    return this.getPlayerEmitters().map((em) => em.snapshot());
  }

  /**
   * Apply a player control mutation and track Undo snapshots + discrete moves.
   */
  adjustEmitter(playerEmitterIndex, param, value, extra = null) {
    if (this.status !== 'running') return false;
    const playerEmitters = this.getPlayerEmitters();
    const emitter = playerEmitters[playerEmitterIndex];
    if (!emitter) return false;

    const beforeSnap = this._captureEmitterSnapshots();
    let changed = false;

    if (param === 'phase') changed = emitter.setPhaseDeg(value);
    else if (param === 'amplitude') changed = emitter.setAmplitude(value);
    else if (param === 'frequency') changed = emitter.setFrequency(value);
    else if (param === 'position') changed = emitter.setPosition(value, extra ?? emitter.y);
    else if (param === 'toggle') changed = emitter.toggleEnabled();

    if (!changed) return false;

    const moveKey = `${emitter.id}:${param}`;
    if (this._lastMovedKey !== moveKey) {
      this._undoStack.push({ snapshots: beforeSnap, moves: this.moves });
      if (this._undoStack.length > 30) this._undoStack.shift();
      this.moves += 1;
      this._lastMovedKey = moveKey;
      this.eventBus?.emit('sim:move', { moves: this.moves, moveLimit: this.moveLimit });
    }

    this.eventBus?.emit('sim:emitterAdjusted', { emitter, param });
    return true;
  }

  commitGesture() {
    this._lastMovedKey = null;
  }

  /**
   * Revert the most recent discrete emitter calibration step.
   */
  undo() {
    if (!this.canUndo()) return false;
    const entry = this._undoStack.pop();
    const playerEmitters = this.getPlayerEmitters();
    entry.snapshots.forEach((snap, idx) => {
      playerEmitters[idx]?.restore(snap);
    });
    this.moves = entry.moves;
    this._lastMovedKey = null;
    this.eventBus?.emit('sim:undo', { moves: this.moves });
    return true;
  }

  /**
   * Explicit solution submission check: locks immediately if all specimens are inside
   * their target regions and below calm disturbance threshold, otherwise provides feedback.
   */
  submitSolution() {
    if (this.status !== 'running') return { ok: false, reason: 'Simulation is not active.' };

    // Refresh instantaneous field metrics before evaluating submit
    for (const sp of this.specimens) {
      sp.step(0, this.simTime, this.emitters, this.obstacles);
    }
    this.cancellationPercent = computeSpatialCancellationPercent(
      this.emitters,
      this.specimens,
      this.simTime,
      this.obstacles
    );
    this.disturbancePercent = Math.max(0, 100 - this.cancellationPercent);

    const allCalmAndInZone =
      this.specimens.length > 0 && this.specimens.every((sp) => sp.inTargetZone && sp.isCalm);

    if (allCalmAndInZone) {
      this.specimens.forEach((sp) => {
        sp.holdProgress = sp.holdRequired;
        sp.isLocked = true;
      });
      this._triggerWin();
      return { ok: true };
    }

    const worstRms = Math.max(...this.specimens.map((s) => s.regionRms));
    const targetThresh = Math.min(...this.specimens.map((s) => s.calmThreshold));
    if (worstRms <= targetThresh) {
      return {
        ok: false,
        reason: 'Field is calm — waiting for specimen to finish centering inside the Target Zone.'
      };
    }
    return {
      ok: false,
      reason: `Disturbance too high (RMS ${worstRms.toFixed(2)} > ${targetThresh.toFixed(2)} threshold). Continue tuning phase and amplitude.`
    };
  }

  _triggerWin() {
    this.status = 'won';
    const finalResult = ScoringEngine.evaluate({
      levelId: this.levelConfig.id,
      accuracy: this.cancellationPercent,
      timeTaken: this.elapsedTime,
      parTime: this.parTime,
      moves: this.moves,
      parMoves: this.parMoves
    });
    this.eventBus?.emit('sim:won', finalResult);
  }

  update(rawDt) {
    if (this.status !== 'running') return;
    const clampedDt = Math.min(PHYSICS_DEFAULTS.maxDeltaTime, Math.max(0, rawDt));
    this._accumulator += clampedDt;

    while (this._accumulator >= PHYSICS_DEFAULTS.fixedDt) {
      this.fixedStep(PHYSICS_DEFAULTS.fixedDt);
      this._accumulator -= PHYSICS_DEFAULTS.fixedDt;
      if (this.status !== 'running') break;
    }
  }

  fixedStep(dt) {
    if (this.status !== 'running') return;
    this.simTime += dt;
    this.elapsedTime += dt;

    for (const sp of this.specimens) {
      const prevLocked = sp.isLocked;
      sp.step(dt, this.simTime, this.emitters, this.obstacles);
      if (!prevLocked && sp.isLocked) {
        this.eventBus?.emit('sim:payloadLocked', { payload: sp });
      }
    }

    this.cancellationPercent = computeSpatialCancellationPercent(
      this.emitters,
      this.specimens,
      this.simTime,
      this.obstacles
    );
    this.disturbancePercent = Math.max(0, 100 - this.cancellationPercent);

    if (!this._wasHighCancel && this.cancellationPercent >= 88) {
      this._wasHighCancel = true;
      this.eventBus?.emit('sim:cancellationAchieved', {
        cancellationPercent: this.cancellationPercent
      });
    } else if (this._wasHighCancel && this.cancellationPercent < 72) {
      this._wasHighCancel = false;
    }

    this.liveScore = ScoringEngine.evaluate({
      levelId: this.levelConfig.id,
      accuracy: this.cancellationPercent,
      timeTaken: this.elapsedTime,
      parTime: this.parTime,
      moves: this.moves,
      parMoves: this.parMoves
    }).score;

    if (this.specimens.length > 0 && this.specimens.every((sp) => sp.isLocked)) {
      this._triggerWin();
      return;
    }

    if (this.timeLimit !== null && this.elapsedTime >= this.timeLimit) {
      this.status = 'lost';
      this.failureReason = `Containment timer (${this.timeLimit}s) expired at ${this.disturbancePercent.toFixed(1)}% disturbance.`;
      this.eventBus?.emit('sim:lost', {
        reason: this.failureReason,
        disturbancePercent: this.disturbancePercent,
        levelId: this.levelConfig.id
      });
      return;
    }

    if (
      this.moveLimit !== null &&
      this.moves > this.moveLimit &&
      this.specimens.some((sp) => !sp.inTargetZone || !sp.isCalm)
    ) {
      this.status = 'lost';
      this.failureReason = `Calibration move limit (${this.moveLimit}) exceeded while chamber remained unstable (${this.disturbancePercent.toFixed(1)}% disturbance).`;
      this.eventBus?.emit('sim:lost', {
        reason: this.failureReason,
        disturbancePercent: this.disturbancePercent,
        levelId: this.levelConfig.id
      });
    }
  }

  reset() {
    this.simTime = 0;
    this.elapsedTime = 0;
    this.moves = 0;
    this.status = 'running';
    this.failureReason = null;
    this.cancellationPercent = 0;
    this.disturbancePercent = 100;
    this.liveScore = 0;
    this._accumulator = 0;
    this._lastMovedKey = null;
    this._wasHighCancel = false;
    this._undoStack = [];
    this.emitters.forEach((em) => em.reset());
    this.specimens.forEach((sp) => sp.reset());
  }
}
