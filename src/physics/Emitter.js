import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from './WaveMath.js';

/**
 * Represents a single wave emitter inside the interferometer chamber.
 * Can be a locked environmental disturbance source or a player-tunable transducer.
 */
export class Emitter {
  /**
   * @param {object} config
   */
  constructor(config) {
    this.id = config.id;
    this.label = config.label || config.id;
    this.isDisturbance = Boolean(config.isDisturbance);
    this.x = config.x ?? 10;
    this.direction = config.direction || 'full'; // 'full' | 'right' | 'left' | 'radial'
    this.amplitude = config.amplitude ?? 1.0;
    this.phaseDeg = normalizeDegrees(config.phaseDeg ?? 0);
    this.k = config.k ?? PHYSICS_DEFAULTS.defaultWaveNumber;
    this.omega = config.omega ?? PHYSICS_DEFAULTS.defaultAngularFreq;
    this.decay = config.decay ?? 0;
    this.enabled = config.enabled !== undefined ? Boolean(config.enabled) : true;

    // Optional modulation for advanced disturbance sources
    this.modulationDepth = config.modulationDepth ?? 0;
    this.modulationFreq = config.modulationFreq ?? 1.2;

    // Player control constraints
    this.minAmplitude = config.minAmplitude ?? 0;
    this.maxAmplitude = config.maxAmplitude ?? 2.0;
    this.lockAmplitude = Boolean(config.lockAmplitude ?? this.isDisturbance);
    this.lockPhase = Boolean(config.lockPhase ?? this.isDisturbance);
    this.lockPosition = Boolean(config.lockPosition ?? true);
    this.minX = config.minX ?? 4;
    this.maxX = config.maxX ?? 96;
    this.allowToggle = Boolean(config.allowToggle ?? false);

    this._initial = {
      x: this.x,
      amplitude: this.amplitude,
      phaseDeg: this.phaseDeg,
      enabled: this.enabled
    };
  }

  /**
   * Set phase angle in degrees (wrapped to [0, 360)) if unlocked.
   * @param {number} deg
   * @returns {boolean} True if value changed
   */
  setPhaseDeg(deg) {
    if (this.lockPhase) return false;
    const next = normalizeDegrees(Math.round(deg));
    if (next === this.phaseDeg) return false;
    this.phaseDeg = next;
    return true;
  }

  /**
   * Set emitter amplitude clamped to [minAmplitude, maxAmplitude] if unlocked.
   * @param {number} amp
   * @returns {boolean} True if value changed
   */
  setAmplitude(amp) {
    if (this.lockAmplitude) return false;
    const clamped = Math.max(this.minAmplitude, Math.min(this.maxAmplitude, amp));
    const rounded = Math.round(clamped * 100) / 100;
    if (rounded === this.amplitude) return false;
    this.amplitude = rounded;
    return true;
  }

  /**
   * Set emitter chamber coordinate if position control is unlocked.
   * @param {number} x
   * @returns {boolean}
   */
  setPosition(x) {
    if (this.lockPosition) return false;
    const clamped = Math.max(this.minX, Math.min(this.maxX, Math.round(x * 10) / 10));
    if (clamped === this.x) return false;
    this.x = clamped;
    return true;
  }

  /**
   * Toggle emitter active state if permitted.
   * @returns {boolean}
   */
  toggleEnabled() {
    if (!this.allowToggle) return false;
    this.enabled = !this.enabled;
    return true;
  }

  /**
   * Restore emitter to its level-start calibration.
   */
  reset() {
    this.x = this._initial.x;
    this.amplitude = this._initial.amplitude;
    this.phaseDeg = this._initial.phaseDeg;
    this.enabled = this._initial.enabled;
  }
}
