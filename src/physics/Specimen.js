import { PHYSICS_DEFAULTS } from '../config/constants.js';
import {
  computePointRms,
  computeSpatialRadiationForce,
  computeTargetRegionRms
} from './SpatialWaveMath.js';

/**
 * Represents a 2D botanical specimen payload inside the interferometer arena.
 * Evaluates area-averaged target-region RMS disturbance, responds to 2D acoustic
 * radiation gradients, and tracks continuous calm stabilization duration.
 */
export class Specimen {
  constructor(config) {
    this.id = config.id || 'specimen-1';
    this.name = config.name || config.label || 'Fern Spore';
    this.label = this.name;
    this.species = config.species || 'fern';

    this.startX = config.startX ?? 50;
    this.startY = config.startY ?? 50;
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;

    this.baseTargetX = config.targetX ?? 50;
    this.baseTargetY = config.targetY ?? 50;
    this.targetX = this.baseTargetX;
    this.targetY = this.baseTargetY;
    this.targetRadius = config.targetRadius ?? config.tolerance ?? 6.5;

    // Optional moving target/specimen orbit (e.g., Chamber 13 Moving Specimen)
    this.orbitAmpX = config.orbitAmpX ?? 0;
    this.orbitAmpY = config.orbitAmpY ?? 0;
    this.orbitFreq = config.orbitFreq ?? 0.55;

    this.calmThreshold = config.calmThreshold ?? 0.24;
    this.holdRequired = config.holdRequired ?? PHYSICS_DEFAULTS.stabilizationHoldRequired;
    this.cradleGain = config.cradleGain ?? 1.4;
    this.selfDriftAmp = config.selfDriftAmp ?? 0;
    this.selfDriftFreq = config.selfDriftFreq ?? 1.0;

    // Live simulation telemetry
    this.holdProgress = 0;
    this.localRms = 0;
    this.regionRms = 0;
    this.disturbanceRatio = 1; // 1 = 100% baseline disturbance, 0 = 0% calm
    this.stabilityPercent = 0;
    this.inTargetZone = false;
    this.isCalm = false;
    this.isLocked = false;
    this.jitterX = 0;
    this.jitterY = 0;
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;
    this.targetX = this.baseTargetX;
    this.targetY = this.baseTargetY;
    this.holdProgress = 0;
    this.localRms = 0;
    this.regionRms = 0;
    this.disturbanceRatio = 1;
    this.stabilityPercent = 0;
    this.inTargetZone = false;
    this.isCalm = false;
    this.isLocked = false;
    this.jitterX = 0;
    this.jitterY = 0;
  }

  step(dt, time, emitters, obstacles) {
    // Update dynamic target position if orbiting
    this.targetX = this.baseTargetX + (this.orbitAmpX ? this.orbitAmpX * Math.sin(this.orbitFreq * time) : 0);
    this.targetY = this.baseTargetY + (this.orbitAmpY ? this.orbitAmpY * Math.cos(this.orbitFreq * time) : 0);

    const coreRadius = Math.min(1.1, this.targetRadius * 0.22);
    const disturbanceOnly = emitters.filter((em) => em.isDisturbance);
    const baseRms = Math.max(
      0.12,
      computeTargetRegionRms(disturbanceOnly, this.targetX, this.targetY, coreRadius, time, obstacles)
    );

    this.localRms = computePointRms(emitters, this.x, this.y, time, obstacles);
    this.regionRms = computeTargetRegionRms(
      emitters,
      this.targetX,
      this.targetY,
      coreRadius,
      time,
      obstacles
    );

    this.disturbanceRatio = Math.max(0, Math.min(2, this.regionRms / baseRms));
    this.stabilityPercent = Math.max(0, Math.min(100, (1 - this.regionRms / baseRms) * 100));

    // 2D acoustic radiation gradient force + gentle optical cradle centering when calm
    const { fx, fy } = computeSpatialRadiationForce(emitters, this.x, this.y, time, obstacles);
    const calmFactor = Math.max(0, 1 - this.localRms / (this.calmThreshold * 2.1));
    const cradleFx = (this.targetX - this.x) * this.cradleGain * calmFactor;
    const cradleFy = (this.targetY - this.y) * this.cradleGain * calmFactor;

    // Optional organic bio-drift
    const bioFx = this.selfDriftAmp ? this.selfDriftAmp * Math.sin(this.selfDriftFreq * time) : 0;
    const bioFy = this.selfDriftAmp ? this.selfDriftAmp * Math.cos(this.selfDriftFreq * time * 0.8) : 0;

    // Damping
    const damp = 4.4;
    const ax = fx + cradleFx + bioFx - damp * this.vx;
    const ay = fy + cradleFy + bioFy - damp * this.vy;

    this.vx = Math.max(-32, Math.min(32, this.vx + ax * dt));
    this.vy = Math.max(-32, Math.min(32, this.vy + ay * dt));
    this.x = Math.max(6, Math.min(94, this.x + this.vx * dt));
    this.y = Math.max(8, Math.min(92, this.y + this.vy * dt));

    // Obstacle 2D collision push-out if blocksPayload
    for (const obs of obstacles) {
      if (!obs.blocksPayload) continue;
      const ox = obs.getX(time);
      const oy = obs.getY(time);
      const hw = (obs.width ?? 6) * 0.5 + 2.5;
      const hh = (obs.height ?? 20) * 0.5 + 2.5;
      const dx = this.x - ox;
      const dy = this.y - oy;
      if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
        if (hw - Math.abs(dx) < hh - Math.abs(dy)) {
          this.x = ox + Math.sign(dx || 1) * hw;
          this.vx *= -0.4;
        } else {
          this.y = oy + Math.sign(dy || 1) * hh;
          this.vy *= -0.4;
        }
      }
    }

    // Visual micro-vibration when local field is agitated
    if (this.localRms > this.calmThreshold) {
      const mag = Math.min(4.5, this.localRms * 3.5);
      this.jitterX = Math.sin(time * 27) * mag;
      this.jitterY = Math.cos(time * 23) * mag;
    } else {
      this.jitterX = 0;
      this.jitterY = 0;
    }

    const distToTarget = Math.hypot(this.x - this.targetX, this.y - this.targetY);
    this.inTargetZone = distToTarget <= this.targetRadius;
    this.isCalm = this.regionRms <= this.calmThreshold && this.localRms <= this.calmThreshold * 1.15;

    if (this.inTargetZone && this.isCalm) {
      this.holdProgress = Math.min(this.holdRequired, this.holdProgress + dt);
    } else {
      this.holdProgress = Math.max(0, this.holdProgress - dt * 1.3);
    }

    this.isLocked = this.holdProgress >= this.holdRequired;
  }

  getLockRatio() {
    return Math.min(1, this.holdProgress / this.holdRequired);
  }

  /**
   * Derive botanical specimen health state directly from real RMS & lock telemetry.
   * @returns {'critical'|'unstable'|'recovering'|'stabilizing'|'stable'}
   */
  getHealthState() {
    if (this.isLocked) return 'stable';
    if (this.isCalm && this.inTargetZone) return 'stabilizing';
    if (this.regionRms <= this.calmThreshold * 1.35) return 'recovering';
    if (this.regionRms <= this.calmThreshold * 2.1) return 'unstable';
    return 'critical';
  }
}
