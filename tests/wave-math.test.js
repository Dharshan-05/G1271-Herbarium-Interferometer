import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computePointRms,
  computeSpatialCancellationPercent,
  computeSpatialRadiationForce,
  computeSpatialTransmission,
  computeTargetRegionRms,
  distanceAttenuation,
  evaluateTotalSpatialWave,
  normalizeDegrees,
  radialDistance
} from '../src/physics/SpatialWaveMath.js';

describe('SpatialWaveMath 2D radial interference kernel', () => {
  it('normalizes positive and negative phase angles into [0, 360)', () => {
    assert.equal(normalizeDegrees(0), 0);
    assert.equal(normalizeDegrees(360), 0);
    assert.equal(normalizeDegrees(-45), 315);
    assert.equal(normalizeDegrees(545), 185);
  });

  it('computes 2D radial distance and monotonically decreasing distance attenuation', () => {
    assert.equal(radialDistance(20, 50, 50, 50), 30);
    assert.equal(radialDistance(20, 20, 50, 60), 50);
    assert.ok(distanceAttenuation(10) > distanceAttenuation(40));
    assert.ok(distanceAttenuation(0) === 1);
  });

  it('produces exact destructive cancellation at equidistant 180° phase opposition', () => {
    const emitters = [
      { id: 'd', isDisturbance: true, enabled: true, x: 20, y: 50, amplitude: 1.1, phaseDeg: 40, k: 0.22, omega: 3.2 },
      { id: 'e', isDisturbance: false, enabled: true, x: 80, y: 50, amplitude: 1.1, phaseDeg: 220, k: 0.22, omega: 3.2 }
    ];

    // Equidistant midline x = 50 has r_d === r_e for all y!
    for (const y of [20, 35, 50, 65, 80]) {
      const w = evaluateTotalSpatialWave(emitters, 50, y, 1.3);
      assert.ok(Math.abs(w) < 1e-10, `Expected ~0 displacement at (50, ${y}), got ${w}`);
    }

    const centerRms = computePointRms(emitters, 50, 50, 0.5);
    assert.ok(centerRms < 1e-10);

    const cancelPct = computeSpatialCancellationPercent(emitters, [{ targetX: 50, targetY: 50, targetRadius: 6 }], 0.5);
    assert.ok(cancelPct > 90, `Expected >90% cancellation, got ${cancelPct}`);
  });

  it('doubles amplitude under constructive interference at equal phase', () => {
    const single = [{ enabled: true, x: 20, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 }];
    const doubled = [
      { enabled: true, x: 20, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { enabled: true, x: 80, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 }
    ];
    const r1 = computePointRms(single, 50, 50, 0);
    const r2 = computePointRms(doubled, 50, 50, 0);
    assert.ok(Math.abs(r2 - r1 * 2) < 1e-6);
  });

  it('casts 2D attenuation shadows behind obstacles', () => {
    const emitter = { enabled: true, x: 18, y: 50, amplitude: 1.0, phaseDeg: 0 };
    const obstacles = [{ x: 35, y: 50, width: 6, height: 30, attenuation: 0.5 }];

    assert.equal(computeSpatialTransmission(emitter, 25, 50, obstacles, 0), 1);
    assert.equal(computeSpatialTransmission(emitter, 50, 50, obstacles, 0), 0.5);
    // Ray above obstacle clears the barrier
    assert.equal(computeSpatialTransmission(emitter, 50, 15, obstacles, 0), 1);
  });

  it('computes area-averaged target disc RMS and 2D radiation force toward nodes', () => {
    const emitters = [
      { enabled: true, x: 20, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { enabled: true, x: 80, y: 50, amplitude: 1.0, phaseDeg: 180, k: 0.22, omega: 3.2 }
    ];
    const discRms = computeTargetRegionRms(emitters, 50, 50, 1.1, 0);
    assert.ok(discRms < 0.2);

    const leftForce = computeSpatialRadiationForce(emitters, 45, 50, 0);
    const rightForce = computeSpatialRadiationForce(emitters, 55, 50, 0);
    assert.ok(leftForce.fx > 0, 'Expected +x force pushing back toward node at x=50');
    assert.ok(rightForce.fx < 0, 'Expected -x force pushing back toward node at x=50');
  });
});
