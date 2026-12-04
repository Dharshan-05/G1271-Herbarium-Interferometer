import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { computeWaveForcesAt } from './WaveMath.js';

/**
 * Represents a suspended botanical specimen payload inside the interferometer basin.
 * Responds dynamically to acoustic radiation gradients, traveling wave momentum,
 * fluid damping, obstacle collisions, and harmonic cradle equilibrium.
 */
export class Payload {
  /**
   * @param {object} config
   */
  constructor(config) {
    this.id = config.id || 'specimen-1';
    this.label = config.label || 'Specimen';
    this.startX = config.startX ?? 50;
    this.x = this.startX;
    this.vx = config.startVx ?? 0;
    this.targetX = config.targetX ?? 50;
    this.tolerance = config.tolerance ?? 4.2;
    this.calmThreshold = config.calmThreshold ?? 0.28;
    this.holdRequired = config.holdRequired ?? PHYSICS_DEFAULTS.stabilizationHoldRequired;
    this.cradleGain = config.cradleGain ?? 0.65;

    // Optional sinusoidal specimen drift (Levels 8+)
    this.selfDriftAmp = config.selfDriftAmp ?? 0;
    this.selfDriftFreq = config.selfDriftFreq ?? 0.9;

    // Live telemetry
    this.holdProgress = 0;
    this.localRms = 0;
    this.inTargetZone = false;
    this.isCalm = false;
    this.isLocked = false;
    this.jitterOffset = 0;
  }

  /**
   * Reset specimen to initial position and zero lock progress.
   */
  reset() {
    this.x = this.startX;
    this.vx = 0;
    this.holdProgress = 0;
    this.localRms = 0;
    this.inTargetZone = false;
    this.isCalm = false;
    this.isLocked = false;
    this.jitterOffset = 0;
  }

  /**
   * Advance payload physics by fixed timestep dt.
   * @param {number} dt
   * @param {number} time
   * @param {Array<object>} emitters
   * @param {Array<object>} obstacles
   */
  step(dt, time, emitters, obstacles) {
    const { gradientForce, driftForce, rms } = computeWaveForcesAt(emitters, this.x, time, obstacles);
    this.localRms = rms;

    // Gentle optical cradle assists centering only when local waves are calmed
    const calmFactor = Math.max(0, 1 - rms / (this.calmThreshold * 1.9));
    const cradleForce = (this.targetX - this.x) * this.cradleGain * calmFactor;

    // Optional intrinsic drift on living motile specimens
    const bioDrift = this.selfDriftAmp
      ? this.selfDriftAmp * Math.sin(this.selfDriftFreq * time)
      : 0;

    // Viscous fluid damping
    const dampingForce = -PHYSICS_DEFAULTS.viscousDamping * this.vx;

    const accel = gradientForce + driftForce + cradleForce + bioDrift + dampingForce;
    this.vx += accel * dt;
    this.vx = Math.max(-PHYSICS_DEFAULTS.maxVelocity, Math.min(PHYSICS_DEFAULTS.maxVelocity, this.vx));
    this.x += this.vx * dt;

    // Chamber boundary reflection
    const minBound = 4;
    const maxBound = PHYSICS_DEFAULTS.domainLength - 4;
    if (this.x < minBound) {
      this.x = minBound;
      this.vx = Math.abs(this.vx) * 0.35;
    } else if (this.x > maxBound) {
      this.x = maxBound;
      this.vx = -Math.abs(this.vx) * 0.35;
    }

    // Solid obstacle repulsion if enabled
    for (const obs of obstacles) {
      if (!obs.blocksPayload) continue;
      const obsX = obs.getX(time);
      const minGap = obs.width * 0.5 + 2.2;
      const delta = this.x - obsX;
      if (Math.abs(delta) < minGap) {
        const pushDir = delta >= 0 ? 1 : -1;
        this.x = obsX + pushDir * minGap;
        this.vx = pushDir * Math.max(4, Math.abs(this.vx) * 0.5);
      }
    }

    // Visual micro-vibration proportional to residual wave energy
    this.jitterOffset = rms > this.calmThreshold ? Math.sin(time * 28) * Math.min(6, rms * 4.5) : 0;

    this.inTargetZone = Math.abs(this.x - this.targetX) <= this.tolerance;
    this.isCalm = rms <= this.calmThreshold;

    if (this.inTargetZone && this.isCalm) {
      this.holdProgress = Math.min(this.holdRequired, this.holdProgress + dt);
    } else {
      // Smoothly bleed hold progress if specimen drifts or ripples spike
      this.holdProgress = Math.max(0, this.holdProgress - dt * 1.4);
    }

    this.isLocked = this.holdProgress >= this.holdRequired;
  }

  /**
   * Normalized lock ratio in [0, 1].
   */
  getLockRatio() {
    return Math.min(1, this.holdProgress / this.holdRequired);
  }
}
