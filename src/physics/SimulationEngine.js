import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { Emitter } from './Emitter.js';
import { Obstacle } from './Obstacle.js';
import { Payload } from './Payload.js';
import { ScoringEngine } from './ScoringEngine.js';
import { computeCancellationPercent, evaluateTotalWave } from './WaveMath.js';

/**
 * Deterministic fixed-timestep interferometer simulation controller.
 * Manages emitters, obstacles, payloads, move budgets, timers, and win/loss evaluation.
 */
export class SimulationEngine {
  /**
   * @param {object} levelConfig
   * @param {import('../core/EventBus.js').EventBus} [eventBus]
   */
  constructor(levelConfig, eventBus = null) {
    this.levelConfig = levelConfig;
    this.eventBus = eventBus;

    this.emitters = (levelConfig.emitters || []).map((cfg) => new Emitter(cfg));
    this.obstacles = (levelConfig.obstacles || []).map((cfg) => new Obstacle(cfg));
    this.payloads = (levelConfig.payloads || []).map((cfg) => new Payload(cfg));

    this.timeLimit = levelConfig.timeLimit ?? null;
    this.moveLimit = levelConfig.moveLimit ?? null;
    this.parTime = levelConfig.parTime ?? 25;
    this.parMoves = levelConfig.parMoves ?? 6;

    this.simTime = 0;
    this.elapsedTime = 0;
    this.moves = 0;
    this.status = 'running'; // 'running' | 'paused' | 'won' | 'lost'
    this.failureReason = null;
    this.cancellationPercent = 0;
    this.liveScore = 0;
    this._accumulator = 0;
    this._lastMovedKey = null;
    this._wasHighCancel = false;
  }

  /**
   * Get only player-controllable emitters.
   */
  getPlayerEmitters() {
    return this.emitters.filter((em) => !em.isDisturbance);
  }

  /**
   * Apply a player control mutation and count discrete calibration moves cleanly.
   * Continuous slider drags on the same control parameter coalesce into a single move
   * until the player switches emitter/parameter or releases.
   * @param {number} playerEmitterIndex
   * @param {'phase'|'amplitude'|'position'|'toggle'} param
   * @param {number|boolean} value
   */
  adjustEmitter(playerEmitterIndex, param, value) {
    if (this.status !== 'running') return false;
    const playerEmitters = this.getPlayerEmitters();
    const emitter = playerEmitters[playerEmitterIndex];
    if (!emitter) return false;

    let changed = false;
    if (param === 'phase') changed = emitter.setPhaseDeg(value);
    else if (param === 'amplitude') changed = emitter.setAmplitude(value);
    else if (param === 'position') changed = emitter.setPosition(value);
    else if (param === 'toggle') changed = emitter.toggleEnabled();

    if (!changed) return false;

    const moveKey = `${emitter.id}:${param}`;
    if (this._lastMovedKey !== moveKey) {
      this.moves += 1;
      this._lastMovedKey = moveKey;
      this.eventBus?.emit('sim:move', { moves: this.moves, moveLimit: this.moveLimit });
    }

    this.eventBus?.emit('sim:emitterAdjusted', { emitter, param });
    return true;
  }

  /**
   * End current gesture grouping so next drag counts as a fresh move.
   */
  commitGesture() {
    this._lastMovedKey = null;
  }

  /**
   * Advance simulation using fixed-timestep accumulation.
   * @param {number} rawDt Seconds since previous frame
   */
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

  /**
   * Execute a single deterministic physics tick.
   * @param {number} dt
   */
  fixedStep(dt) {
    if (this.status !== 'running') return;
    this.simTime += dt;
    this.elapsedTime += dt;

    for (const payload of this.payloads) {
      const prevLocked = payload.isLocked;
      payload.step(dt, this.simTime, this.emitters, this.obstacles);
      if (!prevLocked && payload.isLocked) {
        this.eventBus?.emit('sim:payloadLocked', { payload });
      }
    }

    const targets = this.payloads.map((p) => p.targetX);
    this.cancellationPercent = computeCancellationPercent(
      this.emitters,
      targets,
      this.simTime,
      this.obstacles
    );

    if (!this._wasHighCancel && this.cancellationPercent >= 90) {
      this._wasHighCancel = true;
      this.eventBus?.emit('sim:cancellationAchieved', {
        cancellationPercent: this.cancellationPercent
      });
    } else if (this._wasHighCancel && this.cancellationPercent < 75) {
      this._wasHighCancel = false;
    }

    // Live estimated score preview
    const preview = ScoringEngine.evaluate({
      levelId: this.levelConfig.id,
      accuracy: this.cancellationPercent,
      timeTaken: this.elapsedTime,
      parTime: this.parTime,
      moves: this.moves,
      parMoves: this.parMoves
    });
    this.liveScore = preview.score;

    // Win check: all payloads centered and stabilized
    if (this.payloads.length > 0 && this.payloads.every((p) => p.isLocked)) {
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
      return;
    }

    // Loss checks: time expiration or move budget exhaustion without stabilization
    if (this.timeLimit !== null && this.elapsedTime >= this.timeLimit) {
      this.status = 'lost';
      this.failureReason = `Thermal containment window (${this.timeLimit}s) expired before all specimens stabilized.`;
      this.eventBus?.emit('sim:lost', { reason: this.failureReason, levelId: this.levelConfig.id });
      return;
    }

    if (
      this.moveLimit !== null &&
      this.moves > this.moveLimit &&
      this.payloads.some((p) => !p.inTargetZone || !p.isCalm)
    ) {
      this.status = 'lost';
      this.failureReason = `Calibration move limit (${this.moveLimit}) exceeded while chamber remained unstable.`;
      this.eventBus?.emit('sim:lost', { reason: this.failureReason, levelId: this.levelConfig.id });
    }
  }

  /**
   * Sample resultant waveform array across the chamber for rendering or testing.
   * @param {number} [sampleCount]
   */
  sampleWaveform(sampleCount = PHYSICS_DEFAULTS.sampleCount) {
    const pts = new Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      const x = (i / (sampleCount - 1)) * PHYSICS_DEFAULTS.domainLength;
      pts[i] = {
        x,
        y: evaluateTotalWave(this.emitters, x, this.simTime, this.obstacles)
      };
    }
    return pts;
  }

  /**
   * Reset chamber to initial level state.
   */
  reset() {
    this.simTime = 0;
    this.elapsedTime = 0;
    this.moves = 0;
    this.status = 'running';
    this.failureReason = null;
    this.cancellationPercent = 0;
    this.liveScore = 0;
    this._accumulator = 0;
    this._lastMovedKey = null;
    this._wasHighCancel = false;
    this.emitters.forEach((em) => em.reset());
    this.payloads.forEach((p) => p.reset());
  }
}
