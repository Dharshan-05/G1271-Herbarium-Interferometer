import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCancellationPercent,
  computeObstacleTransmission,
  computeRmsAmplitude,
  computeWaveForcesAt,
  evaluateTotalWave,
  normalizeDegrees
} from '../src/physics/WaveMath.js';

describe('WaveMath interference kernel', () => {
  it('normalizes positive and negative phase angles into [0, 360)', () => {
    assert.equal(normalizeDegrees(0), 0);
    assert.equal(normalizeDegrees(360), 0);
    assert.equal(normalizeDegrees(-45), 315);
    assert.equal(normalizeDegrees(545), 185);
  });

  it('produces exact destructive cancellation at 180° phase opposition', () => {
    const emitters = [
      { id: 'd', isDisturbance: true, enabled: true, x: 10, direction: 'full', amplitude: 1.2, phaseDeg: 40, k: 0.24, omega: 3.2 },
      { id: 'e', isDisturbance: false, enabled: true, x: 10, direction: 'full', amplitude: 1.2, phaseDeg: 220, k: 0.24, omega: 3.2 }
    ];

    for (const x of [15, 35, 50, 75]) {
      const y = evaluateTotalWave(emitters, x, 1.3);
      assert.ok(Math.abs(y) < 1e-10, `Expected ~0 displacement at x=${x}, got ${y}`);
    }

    const rms = computeRmsAmplitude(emitters, 50, 0.5);
    assert.ok(rms < 1e-10);

    const cancelPct = computeCancellationPercent(emitters, [50], 0.5);
    assert.ok(cancelPct > 99.9);
  });

  it('doubles amplitude under constructive interference at equal phase', () => {
    const single = [{ enabled: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.25, omega: 3.0 }];
    const doubled = [
      { enabled: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.25, omega: 3.0 },
      { enabled: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.25, omega: 3.0 }
    ];
    const r1 = computeRmsAmplitude(single, 50, 0);
    const r2 = computeRmsAmplitude(doubled, 50, 0);
    assert.ok(Math.abs(r2 - r1 * 2) < 1e-6);
  });

  it('attenuates waves passing across obstacle baffles', () => {
    const emitter = { enabled: true, x: 10, direction: 'right', amplitude: 1.0, phaseDeg: 0 };
    const obstacles = [{ x: 25, width: 4, attenuation: 0.5 }];

    assert.equal(computeObstacleTransmission(emitter, 15, obstacles, 0), 1);
    assert.equal(computeObstacleTransmission(emitter, 50, obstacles, 0), 0.5);
  });

  it('generates restoring acoustic gradient force toward a standing-wave node', () => {
    const emitters = [
      { enabled: true, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.08, omega: 3.2 },
      { enabled: true, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 180, k: -0.08, omega: 3.2 }
    ];
    const leftOfNode = computeWaveForcesAt(emitters, 42, 0);
    const rightOfNode = computeWaveForcesAt(emitters, 58, 0);
    assert.ok(leftOfNode.gradientForce > 0, 'Expected positive force pushing right toward node x=50');
    assert.ok(rightOfNode.gradientForce < 0, 'Expected negative force pushing left toward node x=50');
  });
});
