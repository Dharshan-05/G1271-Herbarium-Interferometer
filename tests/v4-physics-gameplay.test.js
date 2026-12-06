import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computePointRms,
  evaluateTotalSpatialWave,
  normalizeDegrees
} from '../src/physics/SpatialWaveMath.js';
import { Specimen } from '../src/physics/Specimen.js';
import { SimulationEngine } from '../src/physics/SimulationEngine.js';
import { getLevelConfig } from '../src/levels/levels.js';

describe('V4 Wave Physics, Specimen States, and Gameplay Constraints', () => {
  it('normalizes 360°, 450°, and -90° phase angles accurately', () => {
    assert.equal(normalizeDegrees(360), 0);
    assert.equal(normalizeDegrees(450), 90);
    assert.equal(normalizeDegrees(-90), 270);
  });

  it('propagates waves over simulation time and scales RMS linearly with amplitude', () => {
    const emLow = [{ enabled: true, x: 20, y: 50, amplitude: 0.5, phaseDeg: 0, k: 0.22, omega: 3.2 }];
    const emHigh = [{ enabled: true, x: 20, y: 50, amplitude: 1.5, phaseDeg: 0, k: 0.22, omega: 3.2 }];

    const w0 = evaluateTotalSpatialWave(emLow, 50, 50, 0);
    const w1 = evaluateTotalSpatialWave(emLow, 50, 50, 0.4);
    assert.notEqual(w0, w1, 'Wave displacement must propagate over time t');

    const rmsLow = computePointRms(emLow, 50, 50, 0);
    const rmsHigh = computePointRms(emHigh, 50, 50, 0);
    assert.ok(Math.abs(rmsHigh - rmsLow * 3) < 1e-6, 'RMS must scale linearly with amplitude');
  });

  it('supports multi-emitter vector superposition across 3 emitters', () => {
    const emitters = [
      { enabled: true, x: 20, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { enabled: true, x: 80, y: 50, amplitude: 0.5, phaseDeg: 180, k: 0.22, omega: 3.2 },
      { enabled: true, x: 50, y: 20, amplitude: 0.5, phaseDeg: 180, k: 0.22, omega: 3.2 }
    ];
    // All 3 emitters are distance 30 from (50, 50); 1.0@0° + 0.5@180° + 0.5@180° = 0!
    const rms = computePointRms(emitters, 50, 50, 0.25);
    assert.ok(rms < 1e-9, `Expected 3-emitter destructive cancellation at (50,50), got RMS=${rms}`);
  });

  it('derives Specimen.getHealthState() across all 5 states from RMS and lock state', () => {
    const sp = new Specimen({ id: 's1', name: 'Fern', calmThreshold: 0.25, holdRequired: 1.5 });
    sp.regionRms = 0.7;
    assert.equal(sp.getHealthState(), 'critical');

    sp.regionRms = 0.45;
    assert.equal(sp.getHealthState(), 'unstable');

    sp.regionRms = 0.30;
    assert.equal(sp.getHealthState(), 'recovering');

    sp.regionRms = 0.15;
    sp.isCalm = true;
    sp.inTargetZone = true;
    assert.equal(sp.getHealthState(), 'stabilizing');

    sp.isLocked = true;
    assert.equal(sp.getHealthState(), 'stable');
  });

  it('enforces level emitter locks and restores state on reset()', () => {
    const sim1 = new SimulationEngine(getLevelConfig(1));
    // Chamber 01 locks amplitude
    assert.equal(sim1.adjustEmitter(0, 'amplitude', 0.5), false);
    assert.equal(sim1.adjustEmitter(0, 'phase', 180), true);
    sim1.commitGesture();
    assert.equal(sim1.moves, 1);

    sim1.reset();
    assert.equal(sim1.moves, 0);
    assert.equal(sim1.getPlayerEmitters()[0].phaseDeg, 40);

    // Chamber 04 locks phase
    const sim4 = new SimulationEngine(getLevelConfig(4));
    assert.equal(sim4.adjustEmitter(0, 'phase', 90), false);
    assert.equal(sim4.adjustEmitter(0, 'amplitude', 0.55), true);
  });
});
