import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Specimen } from '../src/physics/Specimen.js';
import { ScoringEngine } from '../src/physics/ScoringEngine.js';
import { SimulationEngine } from '../src/physics/SimulationEngine.js';
import { getLevelConfig } from '../src/levels/levels.js';

describe('Specimen 2D physics, Undo/Submit, and ScoringEngine', () => {
  it('locks specimen when calmed inside 2D target radius for holdRequired duration', () => {
    const sp = new Specimen({
      id: 's1',
      name: 'Fern Spore',
      species: 'fern',
      startX: 50,
      startY: 50,
      targetX: 50,
      targetY: 50,
      targetRadius: 6,
      calmThreshold: 0.25,
      holdRequired: 1.0
    });

    const quietEmitters = [
      { isDisturbance: true, enabled: true, x: 20, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { isDisturbance: false, enabled: true, x: 80, y: 50, amplitude: 1.0, phaseDeg: 180, k: 0.22, omega: 3.2 }
    ];

    for (let i = 0; i < 65; i += 1) {
      sp.step(1 / 60, i / 60, quietEmitters, []);
    }

    assert.equal(sp.isCalm, true);
    assert.equal(sp.inTargetZone, true);
    assert.equal(sp.isLocked, true);
  });

  it('repels specimen from 2D solid collision obstacles', () => {
    const sp = new Specimen({ id: 's1', startX: 48, startY: 50, targetX: 60, targetY: 50 });
    const obstacles = [
      {
        width: 6,
        height: 20,
        blocksPayload: true,
        getX: () => 50,
        getY: () => 50,
        getAttenuation: () => 0
      }
    ];
    sp.step(1 / 60, 0, [], obstacles);
    assert.ok(sp.x <= 45.0, `Expected specimen repelled left of 2D barrier, got ${sp.x}`);
  });

  it('supports undo and explicit submitSolution validation in SimulationEngine', () => {
    const sim = new SimulationEngine(getLevelConfig(1));
    const initialPhase = sim.getPlayerEmitters()[0].phaseDeg;

    sim.adjustEmitter(0, 'phase', 120);
    sim.commitGesture();
    assert.equal(sim.moves, 1);
    assert.equal(sim.canUndo(), true);

    assert.equal(sim.undo(), true);
    assert.equal(sim.moves, 0);
    assert.equal(sim.getPlayerEmitters()[0].phaseDeg, initialPhase);

    // Submitting prematurely before calm fails cleanly
    const badSubmit = sim.submitSolution();
    assert.equal(badSubmit.ok, false);

    // Tuning to 180° and letting specimen glide to (50, 50) then submitting succeeds immediately
    sim.adjustEmitter(0, 'phase', 180);
    sim.commitGesture();
    for (let i = 0; i < 65; i += 1) {
      sim.fixedStep(1 / 60);
    }
    const okSubmit = sim.submitSolution();
    assert.equal(okSubmit.ok, true);
    assert.equal(sim.status, 'won');
  });

  it('computes 3-star vs 1-star ratings accurately', () => {
    const threeStar = ScoringEngine.evaluate({
      levelId: 5,
      accuracy: 95,
      timeTaken: 14,
      parTime: 25,
      moves: 3,
      parMoves: 5
    });
    assert.equal(threeStar.stars, 3);

    const oneStar = ScoringEngine.evaluate({
      levelId: 5,
      accuracy: 70,
      timeTaken: 60,
      parTime: 25,
      moves: 20,
      parMoves: 5
    });
    assert.equal(oneStar.stars, 1);
    assert.ok(threeStar.score > oneStar.score);
  });
});
