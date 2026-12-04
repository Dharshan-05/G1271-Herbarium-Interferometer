import { LEVEL_METADATA } from './levelCatalog.js';

/**
 * Temporary base loader returning Level 1-style wave configuration until
 * Phase 5 populates all 20 custom chamber topologies.
 */
export function getLevelConfig(levelId) {
  const meta = LEVEL_METADATA.find((m) => m.id === levelId) || LEVEL_METADATA[0];
  return {
    ...meta,
    parTime: 24,
    parMoves: 5,
    emitters: [
      { id: 'dist-1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.28, omega: 3.4 },
      { id: 'em-1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 45, k: 0.28, omega: 3.4, lockAmplitude: false }
    ],
    obstacles: [],
    payloads: [
      { id: 'p-1', label: 'Fern Spore', startX: 56, targetX: 50, tolerance: 4.5, calmThreshold: 0.26 }
    ]
  };
}
