import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Payload } from '../src/physics/Payload.js';
import { ScoringEngine } from '../src/physics/ScoringEngine.js';

describe('Payload physics and ScoringEngine', () => {
  it('locks payload when calmed inside target brackets for holdRequired duration', () => {
    const payload = new Payload({
      id: 'p1',
      startX: 50,
      targetX: 50,
      tolerance: 4,
      calmThreshold: 0.25,
      holdRequired: 1.0
    });

    const quietEmitters = [
      { enabled: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.24, omega: 3.2 },
      { enabled: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 180, k: 0.24, omega: 3.2 }
    ];

    for (let i = 0; i < 65; i += 1) {
      payload.step(1 / 60, i / 60, quietEmitters, []);
    }

    assert.equal(payload.isCalm, true);
    assert.equal(payload.inTargetZone, true);
    assert.equal(payload.isLocked, true);
  });

  it('pushes payload away from target when uncancelled directional wave strikes', () => {
    const payload = new Payload({
      id: 'p1',
      startX: 50,
      targetX: 50,
      tolerance: 3,
      calmThreshold: 0.25,
      holdRequired: 1.5
    });

    const noisyEmitters = [
      { enabled: true, x: 10, direction: 'right', amplitude: 1.5, phaseDeg: 0, k: 0.24, omega: 3.2 }
    ];

    for (let i = 0; i < 120; i += 1) {
      payload.step(1 / 60, i / 60, noisyEmitters, []);
    }

    assert.equal(payload.isCalm, false);
    assert.equal(payload.isLocked, false);
    assert.ok(payload.x > 53, `Expected rightward radiation push beyond x=53, got ${payload.x}`);
  });

  it('repels payload from solid collision barriers', () => {
    const payload = new Payload({ id: 'p1', startX: 48, targetX: 60 });
    const obstacles = [
      {
        width: 4,
        blocksPayload: true,
        getX: () => 50,
        getAttenuation: () => 0
      }
    ];
    payload.step(1 / 60, 0, [], obstacles);
    assert.ok(payload.x <= 46.0, `Expected payload repelled left of barrier, got ${payload.x}`);
  });

  it('computes 3-star vs 1-star ratings accurately', () => {
    const threeStar = ScoringEngine.evaluate({
      levelId: 5,
      accuracy: 98,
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
