import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 11–15: Advanced
 * Introduces harmonic modulation, baffle attenuation shadows, dual simultaneous payloads,
 * strict calibration move limits, and spatial emitter positioning.
 */
export const TIER_3_LEVELS = [
  defineLevel({
    id: 11,
    name: 'Harmonic Modulation',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Cancel both a pulsing modulated ripple and its secondary harmonic wave.',
    parTime: 34,
    parMoves: 8,
    emitters: [
      { id: 'd1', label: 'Pulsed Surge', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.1, phaseDeg: 20, k: 0.20, omega: 3.1, modulationDepth: 0.22, modulationFreq: 1.4 },
      { id: 'd2', label: 'Harmonic β', isDisturbance: true, x: 10, direction: 'full', amplitude: 0.75, phaseDeg: 140, k: 0.30, omega: 3.6 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.6, phaseDeg: 0, k: 0.20, omega: 3.1, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 90, k: 0.30, omega: 3.6, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Fern Rhizome', startX: 54, targetX: 50, tolerance: 3.8, calmThreshold: 0.28, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.1, phase: 200 },
      { amplitude: 0.75, phase: 320 }
    ]
  }),

  defineLevel({
    id: 12,
    name: 'Baffle Shadow',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'The glass baffle cuts Disturbance α by 50% before it reaches the specimen. Tune Emitter A accordingly.',
    parTime: 30,
    parMoves: 6,
    obstacles: [
      { id: 'b1', x: 24, width: 4, attenuation: 0.5, oscillateAmp: 0 }
    ],
    emitters: [
      // d1 at x=8 crosses baffle at x=24 => attenuated to 0.70 at target x=60; e1 at x=33.133 (Δx=25.133 = 1λ for k=0.25)
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 8, direction: 'right', amplitude: 1.4, phaseDeg: 30, k: 0.25, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 33.13, direction: 'right', amplitude: 1.2, phaseDeg: 90, k: 0.25, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Glasswort Pod', startX: 64, targetX: 60, tolerance: 3.6, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 0.7, phase: 210 }
    ]
  }),

  defineLevel({
    id: 13,
    name: 'Twin Specimen Cradle',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Align dual standing-wave nodes at x = 35 and x = 65 to stabilize both specimens together.',
    parTime: 32,
    parMoves: 6,
    emitters: [
      // k = pi / 30 = 0.10472 => nodes separated by 30 units at 35 & 65 when phase = 0
      { id: 'd1', label: 'Standing Carrier', isDisturbance: true, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.10472, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 0.65, phaseDeg: 180, k: -0.10472, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Specimen West', startX: 43, targetX: 35, tolerance: 3.6, calmThreshold: 0.24, holdRequired: 1.8 },
      { id: 'p2', label: 'Specimen East', startX: 57, targetX: 65, tolerance: 3.6, calmThreshold: 0.24, holdRequired: 1.8 }
    ],
    solution: [
      { amplitude: 1.0, phase: 0 }
    ]
  }),

  defineLevel({
    id: 14,
    name: 'Calibration Budget',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Restore stillness within a strict 6-move calibration budget.',
    parTime: 32,
    parMoves: 4,
    moveLimit: 6,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.1, phaseDeg: 50, k: 0.20, omega: 3.1 },
      { id: 'd2', label: 'Disturbance β', isDisturbance: true, x: 10, direction: 'full', amplitude: 0.9, phaseDeg: 290, k: 0.32, omega: 3.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 0, k: 0.20, omega: 3.1, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 0, k: 0.32, omega: 3.5, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Spore Cluster', startX: 54, targetX: 50, tolerance: 3.6, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.1, phase: 230 },
      { amplitude: 0.9, phase: 110 }
    ]
  }),

  defineLevel({
    id: 15,
    name: 'Micro-Tolerance Node',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Phase is hardware-locked. Slide Emitter A along the rail to align wavelengths into the tight target.',
    parTime: 30,
    parMoves: 5,
    emitters: [
      // k = 0.25 => lambda = 25.133. d1 at x=10 => x=35 aligns within 0.03 rad!
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.2, phaseDeg: 0, k: 0.25, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 24, direction: 'full', amplitude: 1.2, phaseDeg: 180, k: 0.25, omega: 3.2, lockAmplitude: true, lockPhase: true, lockPosition: false, minX: 20, maxX: 44 }
    ],
    payloads: [
      { id: 'p1', label: 'Moss Core', startX: 53, targetX: 50, tolerance: 2.3, calmThreshold: 0.18, holdRequired: 1.9 }
    ],
    solution: [
      { position: 35 }
    ]
  })
];
