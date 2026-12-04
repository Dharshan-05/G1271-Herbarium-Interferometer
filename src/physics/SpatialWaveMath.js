import { PHYSICS_DEFAULTS } from '../config/constants.js';

/**
 * Spatial 2D radial wave interference kernel implementing:
 *   W_i(x, y, t) = A_i * D(r_i) * tau_i(x, y, t) * sin(k_i * r_i - omega_i * t + phi_i)
 * across a normalized 2D arena [0..100] x [0..100].
 */

export function normalizeDegrees(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute radial Euclidean distance from emitter (ex, ey) to point (x, y).
 */
export function radialDistance(ex, ey, x, y) {
  return Math.hypot(x - ex, y - ey);
}

/**
 * Numerically stable spatial attenuation D(r) = 1 / (1 + alpha * r).
 */
export function distanceAttenuation(r, alpha = 0.008) {
  return 1 / (1 + alpha * r);
}

/**
 * Line-segment vs axis-aligned bounding-box intersection check (Liang-Barsky)
 * used to determine whether a wave ray from (x1, y1) to (x2, y2) crosses a 2D obstacle.
 */
export function segmentIntersectsRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  const minX = rx - rw * 0.5;
  const maxX = rx + rw * 0.5;
  const minY = ry - rh * 0.5;
  const maxY = ry + rh * 0.5;

  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];

  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Compute cumulative 2D transmission factor tau in [0, 1] from emitter to (x, y).
 */
export function computeSpatialTransmission(emitter, x, y, obstacles, time) {
  if (!obstacles || obstacles.length === 0) return 1;
  let transmission = 1;
  for (const obs of obstacles) {
    const ox = obs.getX ? obs.getX(time) : obs.x;
    const oy = obs.getY ? obs.getY(time) : (obs.y ?? 50);
    const ow = obs.width ?? 6;
    const oh = obs.height ?? 18;
    const atten = obs.getAttenuation ? obs.getAttenuation(time) : (obs.attenuation ?? 0);
    if (atten <= 0) continue;
    // Ignore if emitter itself sits inside the obstacle
    if (Math.abs(emitter.x - ox) < ow * 0.5 && Math.abs((emitter.y ?? 50) - oy) < oh * 0.5) continue;
    if (segmentIntersectsRect(emitter.x, emitter.y ?? 50, x, y, ox, oy, ow, oh)) {
      transmission *= Math.max(0, 1 - atten);
    }
  }
  return transmission;
}

/**
 * Evaluate a single emitter's 2D radial wave displacement W_i(x, y, t).
 */
export function evaluateSpatialEmitterWave(emitter, x, y, time, obstacles = []) {
  if (!emitter.enabled || emitter.amplitude <= 0) return 0;
  const ey = emitter.y ?? 50;
  const r = radialDistance(emitter.x, ey, x, y);
  const attenAlpha = emitter.attenuationAlpha ?? 0.008;
  const d = distanceAttenuation(r, attenAlpha);
  const tau = computeSpatialTransmission(emitter, x, y, obstacles, time);
  if (tau <= 0) return 0;

  const k = emitter.k ?? PHYSICS_DEFAULTS.defaultWaveNumber;
  const omega = emitter.omega ?? PHYSICS_DEFAULTS.defaultAngularFreq;
  const phi = degToRad(emitter.phaseDeg ?? 0);
  const mod = emitter.modulationDepth
    ? 1 + emitter.modulationDepth * Math.sin((emitter.modulationFreq ?? 1.2) * time)
    : 1;

  return emitter.amplitude * mod * d * tau * Math.sin(k * r - omega * time + phi);
}

/**
 * Evaluate superposed total wave field W(x, y, t) across all active emitters.
 */
export function evaluateTotalSpatialWave(emitters, x, y, time, obstacles = []) {
  let sum = 0;
  for (let i = 0; i < emitters.length; i += 1) {
    sum += evaluateSpatialEmitterWave(emitters[i], x, y, time, obstacles);
  }
  return sum;
}

/**
 * Compute cycle-averaged RMS intensity at a single 2D coordinate (x, y).
 */
export function computePointRms(emitters, x, y, time, obstacles = []) {
  const samples = 12;
  const period = (2 * Math.PI) / PHYSICS_DEFAULTS.defaultAngularFreq;
  let sq = 0;
  for (let s = 0; s < samples; s += 1) {
    const dt = (s / samples) * period;
    const w = evaluateTotalSpatialWave(emitters, x, y, time + dt, obstacles);
    sq += w * w;
  }
  return Math.sqrt(sq / samples);
}

/**
 * Compute area-averaged RMS intensity over a specimen's circular target disc
 * using a deterministic 9-point quadrature pattern (center + 4 inner + 4 outer).
 */
export function computeTargetRegionRms(emitters, targetX, targetY, targetRadius, time, obstacles = []) {
  const r1 = targetRadius * 0.45;
  const r2 = targetRadius * 0.85;
  const pts = [
    [targetX, targetY],
    [targetX + r1, targetY],
    [targetX - r1, targetY],
    [targetX, targetY + r1],
    [targetX, targetY - r1],
    [targetX + r2 * 0.707, targetY + r2 * 0.707],
    [targetX - r2 * 0.707, targetY + r2 * 0.707],
    [targetX + r2 * 0.707, targetY - r2 * 0.707],
    [targetX - r2 * 0.707, targetY - r2 * 0.707]
  ];

  let rmsSum = 0;
  for (let i = 0; i < pts.length; i += 1) {
    rmsSum += computePointRms(emitters, pts[i][0], pts[i][1], time, obstacles);
  }
  return rmsSum / pts.length;
}

/**
 * Compute spatial 2D acoustic radiation gradient force (-grad <W^2>) at (x, y)
 * so specimens drift away from high-energy crests and settle into calm interference nodes.
 */
export function computeSpatialRadiationForce(emitters, x, y, time, obstacles = []) {
  const d = 1.2;
  const eLeft = Math.pow(computePointRms(emitters, Math.max(0, x - d), y, time, obstacles), 2);
  const eRight = Math.pow(computePointRms(emitters, Math.min(100, x + d), y, time, obstacles), 2);
  const eUp = Math.pow(computePointRms(emitters, x, Math.max(0, y - d), time, obstacles), 2);
  const eDown = Math.pow(computePointRms(emitters, x, Math.min(100, y + d), time, obstacles), 2);

  const gradX = (eRight - eLeft) / (2 * d);
  const gradY = (eDown - eUp) / (2 * d);
  const gain = 18.0;

  return {
    fx: -gain * gradX,
    fy: -gain * gradY
  };
}

/**
 * Compute cancellation accuracy & stability percentage [0..100] across all specimen target discs
 * relative to baseline disturbance-only RMS intensity.
 */
export function computeSpatialCancellationPercent(emitters, specimens, time, obstacles = []) {
  if (!specimens || specimens.length === 0) return 0;
  const disturbanceOnly = emitters.filter((em) => em.isDisturbance);
  let total = 0;

  for (const sp of specimens) {
    const tx = sp.targetX ?? 50;
    const ty = sp.targetY ?? 50;
    const rad = Math.min(0.4, (sp.targetRadius ?? 6) * 0.08);
    const baseRms = Math.max(0.08, computeTargetRegionRms(disturbanceOnly, tx, ty, rad, time, obstacles));
    const netRms = computeTargetRegionRms(emitters, tx, ty, rad, time, obstacles);
    const ratio = Math.max(0, Math.min(1, 1 - netRms / baseRms));
    total += ratio * 100;
  }

  return total / specimens.length;
}
