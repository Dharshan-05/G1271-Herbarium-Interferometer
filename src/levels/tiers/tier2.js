import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 06–10: Intermediate
 * Introduces dual emitters, orthogonal phase triangulation, motile payloads,
 * locked hardware gain, and narrow standing-wave pocket trapping.
 */
export const TIER_2_LEVELS = [
  defineLevel({
    id: 6,
    name: 'Dual Emitter Matrix',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Neutralize opposing chamber disturbances with both Emitter A and Emitter B.',
    parTime: 30,
    parMoves: 8,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 0.9, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { id: 'd2', label: 'Disturbance β', isDisturbance: true, x: 90, direction: 'full', amplitude: 0.9, phaseDeg: 60, k: -0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 45, k: 0.22, omega: 3.2, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 90, direction: 'full', amplitude: 0.5, phaseDeg: 90, k: -0.22, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Iris Bulb', startX: 55, targetX: 50, tolerance: 4.0, calmThreshold: 0.25, holdRequired: 1.8 }
    ],
    solution: [
      { amplitude: 0.9, phase: 180 },
      { amplitude: 0.9, phase: 240 }
    ]
  }),

  defineLevel({
    id: 7,
    name: 'Cross-Phase Resonance',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Separate and cancel two overlapping wavenumbers (k₁ and k₂) simultaneously.',
    parTime: 32,
    parMoves: 8,
    emitters: [
      { id: 'd1', label: 'Low-k Ripple', isDisturbance: true, x: 15, direction: 'full', amplitude: 1.0, phaseDeg: 30, k: 0.18, omega: 3.1 },
      { id: 'd2', label: 'High-k Ripple', isDisturbance: true, x: 15, direction: 'full', amplitude: 0.8, phaseDeg: 120, k: 0.30, omega: 3.5 },
      { id: 'e1', label: 'Emitter A (k₁)', isDisturbance: false, x: 15, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.18, omega: 3.1, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B (k₂)', isDisturbance: false, x: 15, direction: 'full', amplitude: 0.4, phaseDeg: 60, k: 0.30, omega: 3.5, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Dewdrop Pod', startX: 46, targetX: 50, tolerance: 3.8, calmThreshold: 0.24, holdRequired: 1.8 }
    ],
    solution: [
      { amplitude: 1.0, phase: 210 },
      { amplitude: 0.8, phase: 300 }
    ]
  }),

  defineLevel({
    id: 8,
    name: 'Drifting Orchid Spore',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Stabilize a self-oscillating orchid specimen by eliminating background wave surge.',
    parTime: 26,
    parMoves: 5,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 12, direction: 'full', amplitude: 1.25, phaseDeg: 100, k: 0.22, omega: 3.3 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 12, direction: 'full', amplitude: 0.8, phaseDeg: 20, k: 0.22, omega: 3.3, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Orchid Spore', startX: 55, targetX: 50, tolerance: 4.0, calmThreshold: 0.24, holdRequired: 1.8, cradleGain: 1.6, selfDriftAmp: 2.2, selfDriftFreq: 1.1 }
    ],
    solution: [
      { amplitude: 1.25, phase: 280 }
    ]
  }),

  defineLevel({
    id: 9,
    name: 'Locked Gain Protocol',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Both emitters have fixed gain (0.85). Angle their phases at ±45° opposite the wave.',
    parTime: 30,
    parMoves: 6,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.2, phaseDeg: 0, k: 0.24, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.85, phaseDeg: 30, k: 0.24, omega: 3.2, lockAmplitude: true },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.85, phaseDeg: 330, k: 0.24, omega: 3.2, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Crystal Seed', startX: 54, targetX: 50, tolerance: 3.8, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { phase: 135 },
      { phase: 225 }
    ]
  }),

  defineLevel({
    id: 10,
    name: 'Bifurcated Sanctuary',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Position a standing-wave calm pocket directly over x = 35 to trap the specimen.',
    parTime: 28,
    parMoves: 6,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 50, direction: 'full', amplitude: 1.15, phaseDeg: 0, k: 0.08, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 0.75, phaseDeg: 180, k: -0.08, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Lotus Embryo', startX: 42, targetX: 35, tolerance: 3.6, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.15, phase: 45 }
    ]
  })
];
