import { PHYSICS_DEFAULTS } from '../config/constants.js';

/**
 * Pure mathematical wave-interference kernel implementing:
 *   y(x, t) = A * tau(x, t) * sin(k * s(x) - omega * t + phi)
 * across directional, radial, and full-chamber modes with obstacle attenuation
 * and RMS energy / radiation-gradient calculation.
 */

/**
 * Normalize angle in degrees to [0, 360).
 * @param {number} deg
 * @returns {number}
 */
export function normalizeDegrees(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Convert degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute spatial propagation distance s(x) and direction sign for an emitter at x.
 * @param {object} emitter
 * @param {number} x
 * @returns {{ distance: number, active: boolean, dirSign: number }}
 */
export function computePropagation(emitter, x) {
  const dx = x - emitter.x;
  const mode = emitter.direction || 'full';

  if (mode === 'right') {
    if (dx < 0) return { distance: 0, active: false, dirSign: 0 };
    return { distance: dx, active: true, dirSign: 1 };
  }
  if (mode === 'left') {
    if (dx > 0) return { distance: 0, active: false, dirSign: 0 };
    return { distance: -dx, active: true, dirSign: -1 };
  }
  if (mode === 'radial') {
    return {
      distance: Math.abs(dx),
      active: true,
      dirSign: dx === 0 ? 0 : Math.sign(dx)
    };
  }
  // 'full' chamber traveling wave along +x (or -x if k < 0)
  return {
    distance: dx,
    active: true,
    dirSign: emitter.k >= 0 ? 1 : -1
  };
}

/**
 * Compute cumulative transmission factor tau in [0, 1] for a wave traveling
 * from emitter.x to sample x through active obstacles.
 * @param {object} emitter
 * @param {number} x
 * @param {Array<object>} obstacles
 * @param {number} time
 * @returns {number}
 */
export function computeObstacleTransmission(emitter, x, obstacles, time) {
  if (!obstacles || obstacles.length === 0) return 1;
  let transmission = 1;
  const minX = Math.min(emitter.x, x);
  const maxX = Math.max(emitter.x, x);

  for (const obs of obstacles) {
    const obsX = obs.getX ? obs.getX(time) : obs.x;
    const halfW = (obs.width ?? 4) * 0.5;
    const atten = obs.getAttenuation ? obs.getAttenuation(time) : (obs.attenuation ?? 0);
    if (atten <= 0) continue;

    // Applies if obstacle lies strictly between emitter and sample point, or overlaps sample point
    if (obsX + halfW >= minX && obsX - halfW <= maxX && Math.abs(emitter.x - obsX) > 0.5) {
      transmission *= Math.max(0, 1 - atten);
    }
  }
  return transmission;
}

/**
 * Evaluate single emitter wave displacement y_j(x, t).
 * @param {object} emitter
 * @param {number} x
 * @param {number} time
 * @param {Array<object>} [obstacles]
 * @returns {number}
 */
export function evaluateEmitterWave(emitter, x, time, obstacles = []) {
  if (!emitter.enabled || emitter.amplitude <= 0) return 0;
  const { distance, active } = computePropagation(emitter, x);
  if (!active) return 0;

  const tau = computeObstacleTransmission(emitter, x, obstacles, time);
  if (tau <= 0) return 0;

  const k = emitter.k ?? PHYSICS_DEFAULTS.defaultWaveNumber;
  const omega = emitter.omega ?? PHYSICS_DEFAULTS.defaultAngularFreq;
  const phi = degToRad(emitter.phaseDeg ?? 0);
  const spatialDecay = emitter.decay ? Math.exp(-emitter.decay * Math.abs(x - emitter.x)) : 1;

  // Optional beat modulation on disturbance emitters
  const modAmp = emitter.modulationDepth
    ? 1 + emitter.modulationDepth * Math.sin((emitter.modulationFreq ?? 1.2) * time)
    : 1;

  return emitter.amplitude * modAmp * tau * spatialDecay * Math.sin(k * distance - omega * time + phi);
}

/**
 * Evaluate total superposed wave displacement at (x, t) across all emitters.
 * @param {Array<object>} emitters
 * @param {number} x
 * @param {number} time
 * @param {Array<object>} [obstacles]
 * @returns {number}
 */
export function evaluateTotalWave(emitters, x, time, obstacles = []) {
  let sum = 0;
  for (let i = 0; i < emitters.length; i += 1) {
    sum += evaluateEmitterWave(emitters[i], x, time, obstacles);
  }
  return sum;
}

/**
 * Compute instantaneous cycle RMS amplitude at position x via 12-point quadrature.
 * When waves cancel destructively at x, RMS approaches 0; at antinodes it peaks.
 * @param {Array<object>} emitters
 * @param {number} x
 * @param {number} time
 * @param {Array<object>} [obstacles]
 * @returns {number}
 */
export function computeRmsAmplitude(emitters, x, time, obstacles = []) {
  const samples = 12;
  const refPeriod = (2 * Math.PI) / PHYSICS_DEFAULTS.defaultAngularFreq;
  let sqSum = 0;
  for (let s = 0; s < samples; s += 1) {
    const dt = (s / samples) * refPeriod;
    const y = evaluateTotalWave(emitters, x, time + dt, obstacles);
    sqSum += y * y;
  }
  return Math.sqrt(sqSum / samples);
}

/**
 * Compute acoustic radiation force (-d/dx <y^2>) and net directional wave drift at x.
 * @param {Array<object>} emitters
 * @param {number} x
 * @param {number} time
 * @param {Array<object>} [obstacles]
 * @returns {{ gradientForce: number, driftForce: number, rms: number }}
 */
export function computeWaveForcesAt(emitters, x, time, obstacles = []) {
  const delta = 1.1;
  const leftX = Math.max(0, x - delta);
  const rightX = Math.min(PHYSICS_DEFAULTS.domainLength, x + delta);
  const span = Math.max(0.5, rightX - leftX);

  const rmsCenter = computeRmsAmplitude(emitters, x, time, obstacles);
  const rmsLeft = computeRmsAmplitude(emitters, leftX, time, obstacles);
  const rmsRight = computeRmsAmplitude(emitters, rightX, time, obstacles);

  // Radiation trap force pulls specimens toward local RMS minima (nodes)
  const energyGrad = (rmsRight * rmsRight - rmsLeft * rmsLeft) / span;
  const gradientForce = -PHYSICS_DEFAULTS.radiationForceGain * energyGrad;

  // Directional traveling momentum weighted by whether local wave is actually active
  let netDirectionFlux = 0;
  let totalRawEnergy = 0;
  for (const em of emitters) {
    if (!em.enabled || em.amplitude <= 0) continue;
    const { active, dirSign } = computePropagation(em, x);
    if (!active) continue;
    const tau = computeObstacleTransmission(em, x, obstacles, time);
    const effAmp = em.amplitude * tau;
    totalRawEnergy += effAmp * effAmp;
    netDirectionFlux += dirSign * effAmp * effAmp;
  }

  const cancellationScale = totalRawEnergy > 0.0001
    ? Math.min(1, (rmsCenter * rmsCenter * 2) / totalRawEnergy)
    : 0;
  const driftForce = PHYSICS_DEFAULTS.travelingDriftGain * netDirectionFlux * cancellationScale;

  return {
    gradientForce,
    driftForce,
    rms: rmsCenter
  };
}

/**
 * Compute cancellation accuracy percentage [0..100] at target positions
 * relative to the baseline disturbance-only RMS amplitude.
 * @param {Array<object>} emitters
 * @param {Array<number>} targetPositions
 * @param {number} time
 * @param {Array<object>} [obstacles]
 * @returns {number}
 */
export function computeCancellationPercent(emitters, targetPositions, time, obstacles = []) {
  if (!targetPositions || targetPositions.length === 0) return 0;
  const disturbanceOnly = emitters.filter((em) => em.isDisturbance);
  let totalPct = 0;

  for (const tx of targetPositions) {
    const baseRms = Math.max(0.08, computeRmsAmplitude(disturbanceOnly, tx, time, obstacles));
    const netRms = computeRmsAmplitude(emitters, tx, time, obstacles);
    const ratio = Math.max(0, Math.min(1, 1 - netRms / baseRms));
    totalPct += ratio * 100;
  }

  return totalPct / targetPositions.length;
}
