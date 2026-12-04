import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LEVELS, getLevelConfig } from '../src/levels/levels.js';
import { SimulationEngine } from '../src/physics/SimulationEngine.js';

describe('All 20 spatial 2D Herbarium Interferometer chambers', () => {
  it('contains exactly 20 sequentially numbered unique chambers with 2D specimens', () => {
    assert.equal(ALL_LEVELS.length, 20);
    ALL_LEVELS.forEach((lvl, idx) => {
      assert.equal(lvl.id, idx + 1);
      assert.ok(lvl.name.length > 0);
      assert.ok(lvl.specimens.length > 0);
      assert.ok(lvl.solution.length > 0);
    });
  });

  it('never auto-solves any chamber without player input', () => {
    for (const meta of ALL_LEVELS) {
      const sim = new SimulationEngine(getLevelConfig(meta.id));
      for (let step = 0; step < 60 * 14; step += 1) {
        sim.fixedStep(1 / 60);
        if (sim.status === 'won') {
          assert.fail(`Chamber ${meta.id} (${meta.name}) auto-won without player intervention`);
        }
      }
    }
  });

  it('deterministically solves all 20 chambers using their valid calibration solutions', () => {
    for (const meta of ALL_LEVELS) {
      const cfg = getLevelConfig(meta.id);
      const sim = new SimulationEngine(cfg);

      cfg.solution.forEach((sol, idx) => {
        if (sol.frequency !== undefined) {
          sim.adjustEmitter(idx, 'frequency', sol.frequency);
          sim.commitGesture();
        }
        if (sol.amplitude !== undefined) {
          sim.adjustEmitter(idx, 'amplitude', sol.amplitude);
          sim.commitGesture();
        }
        if (sol.phase !== undefined) {
          sim.adjustEmitter(idx, 'phase', sol.phase);
          sim.commitGesture();
        }
        if (sol.position !== undefined) {
          sim.adjustEmitter(idx, 'position', sol.position[0], sol.position[1]);
          sim.commitGesture();
        }
      });

      for (let step = 0; step < 60 * 20; step += 1) {
        sim.fixedStep(1 / 60);
        if (sim.status !== 'running') break;
      }

      assert.equal(
        sim.status,
        'won',
        `Chamber ${cfg.id} (${cfg.name}) failed to win: status=${sim.status}, reason=${sim.failureReason}`
      );
      assert.ok(sim.cancellationPercent >= 80, `Expected >=80% cancellation on Chamber ${cfg.id}, got ${sim.cancellationPercent}`);
    }
  });

  it('triggers failure state when move limit or time limit expires', () => {
    const timedCfg = getLevelConfig(18);
    const timedSim = new SimulationEngine(timedCfg);
    for (let i = 0; i < 60 * (timedCfg.timeLimit + 2); i += 1) {
      timedSim.fixedStep(1 / 60);
      if (timedSim.status !== 'running') break;
    }
    assert.equal(timedSim.status, 'lost');

    const moveCfg = getLevelConfig(14);
    const moveSim = new SimulationEngine(moveCfg);
    for (let m = 0; m <= moveCfg.moveLimit + 1; m += 1) {
      moveSim.adjustEmitter(0, 'phase', (m * 10) % 360);
      moveSim.commitGesture();
    }
    moveSim.fixedStep(1 / 60);
    assert.equal(moveSim.status, 'lost');
  });
});
