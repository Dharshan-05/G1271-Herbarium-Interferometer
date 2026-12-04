import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from './SpatialWaveMath.js';

/**
 * Represents a 2D spatial radial wave emitter inside the interferometer arena.
 * Supports locked disturbance sources and player-tunable transducers with
 * phase, amplitude, optional frequency, optional 2D position, and toggle constraints.
 */
export class Emitter {
  constructor(config) {
    this.id = config.id;
    this.label = config.label || config.id;
    this.isDisturbance = Boolean(config.isDisturbance);
    this.x = config.x ?? 20;
    this.y = config.y ?? 50;
    this.waveColor = config.waveColor || (this.isDisturbance ? 'violet' : 'blue');
    this.amplitude = config.amplitude ?? 1.0;
    this.phaseDeg = normalizeDegrees(config.phaseDeg ?? 0);
    this.k = config.k ?? PHYSICS_DEFAULTS.defaultWaveNumber;
    this.omega = config.omega ?? PHYSICS_DEFAULTS.defaultAngularFreq;
    this.attenuationAlpha = config.attenuationAlpha ?? 0.008;
    this.enabled = config.enabled !== undefined ? Boolean(config.enabled) : true;

    // Optional modulation for advanced disturbance sources
    this.modulationDepth = config.modulationDepth ?? 0;
    this.modulationFreq = config.modulationFreq ?? 1.2;

    // Control bounds and hardware locks
    this.minAmplitude = config.minAmplitude ?? 0;
    this.maxAmplitude = config.maxAmplitude ?? 2.0;
    this.minK = config.minK ?? 0.14;
    this.maxK = config.maxK ?? 0.42;
    this.minX = config.minX ?? 8;
    this.maxX = config.maxX ?? 92;
    this.minY = config.minY ?? 12;
    this.maxY = config.maxY ?? 88;

    this.lockAmplitude = Boolean(config.lockAmplitude ?? this.isDisturbance);
    this.lockPhase = Boolean(config.lockPhase ?? this.isDisturbance);
    this.lockFrequency = Boolean(config.lockFrequency ?? true);
    this.lockPosition = Boolean(config.lockPosition ?? true);
    this.allowToggle = Boolean(config.allowToggle ?? false);
    this.lockReason = config.lockReason || 'Hardware calibration locked for this chamber.';

    this._initial = this.snapshot();
  }

  setPhaseDeg(deg) {
    if (this.lockPhase) return false;
    const next = normalizeDegrees(Math.round(deg));
    if (next === this.phaseDeg) return false;
    this.phaseDeg = next;
    return true;
  }

  setAmplitude(amp) {
    if (this.lockAmplitude) return false;
    const clamped = Math.max(this.minAmplitude, Math.min(this.maxAmplitude, amp));
    const rounded = Math.round(clamped * 100) / 100;
    if (rounded === this.amplitude) return false;
    this.amplitude = rounded;
    return true;
  }

  setFrequency(k) {
    if (this.lockFrequency) return false;
    const clamped = Math.max(this.minK, Math.min(this.maxK, k));
    const rounded = Math.round(clamped * 100) / 100;
    if (rounded === this.k) return false;
    this.k = rounded;
    return true;
  }

  setPosition(x, y = this.y) {
    if (this.lockPosition) return false;
    const nx = Math.max(this.minX, Math.min(this.maxX, Math.round(x * 10) / 10));
    const ny = Math.max(this.minY, Math.min(this.maxY, Math.round(y * 10) / 10));
    if (nx === this.x && ny === this.y) return false;
    this.x = nx;
    this.y = ny;
    return true;
  }

  toggleEnabled() {
    if (!this.allowToggle) return false;
    this.enabled = !this.enabled;
    return true;
  }

  snapshot() {
    return {
      x: this.x,
      y: this.y,
      amplitude: this.amplitude,
      phaseDeg: this.phaseDeg,
      k: this.k,
      enabled: this.enabled
    };
  }

  restore(snap) {
    if (!snap) return;
    this.x = snap.x;
    this.y = snap.y;
    this.amplitude = snap.amplitude;
    this.phaseDeg = snap.phaseDeg;
    this.k = snap.k;
    this.enabled = snap.enabled;
  }

  reset() {
    this.restore(this._initial);
  }
}
