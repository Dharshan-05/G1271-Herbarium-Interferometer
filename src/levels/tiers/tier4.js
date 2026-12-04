import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 16–20: Expert
 * Multi-emitter harmonic synthesis, oscillating baffles, strict time deadlines,
 * dual payloads, and the Grand Herbarium Resonance finale.
 */
export const TIER_4_LEVELS = [
  defineLevel({
    id: 16,
    name: 'Tri-Beam Conservatory',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Coordinate three harmonic emitters to cancel three distinct frequency bands.',
    parTime: 40,
    parMoves: 10,
    emitters: [
      { id: 'd1', label: 'Sub-Band α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 15, k: 0.16, omega: 2.9 },
      { id: 'd2', label: 'Mid-Band β', isDisturbance: true, x: 10, direction: 'full', amplitude: 0.85, phaseDeg: 135, k: 0.24, omega: 3.3 },
      { id: 'd3', label: 'High-Band γ', isDisturbance: true, x: 10, direction: 'full', amplitude: 0.7, phaseDeg: 255, k: 0.34, omega: 3.7 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 0, k: 0.16, omega: 2.9, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 0, k: 0.24, omega: 3.3, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 10, direction: 'full', amplitude: 0.5, phaseDeg: 0, k: 0.34, omega: 3.7, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Aloe Specimen', startX: 55, targetX: 50, tolerance: 3.2, calmThreshold: 0.22, holdRequired: 1.9 }
    ],
    solution: [
      { amplitude: 1.0, phase: 195 },
      { amplitude: 0.85, phase: 315 },
      { amplitude: 0.7, phase: 75 }
    ]
  }),

  defineLevel({
    id: 17,
    name: 'Oscillating Shutter',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Trap two specimens past a moving central barrier while countering an attenuated surge.',
    parTime: 42,
    parMoves: 9,
    obstacles: [
      { id: 'b1', x: 15, width: 4, attenuation: 0.5, oscillateAmp: 0 },
      { id: 'b2', x: 50, width: 3.5, attenuation: 0, oscillateAmp: 3.5, oscillateSpeed: 1.3, blocksPayload: true }
    ],
    emitters: [
      { id: 'd1', label: 'Standing Carrier', isDisturbance: true, x: 50, direction: 'full', amplitude: 0.95, phaseDeg: 0, k: 0.10472, omega: 3.2 },
      // d2 at x=5, k=pi/10=0.31416 crosses baffle b1 (atten 0.5) => arrives at x>=25 with A=0.40
      { id: 'd2', label: 'Side Surge', isDisturbance: true, x: 5, direction: 'right', amplitude: 0.8, phaseDeg: 40, k: 0.31416, omega: 3.4 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 0.6, phaseDeg: 180, k: -0.10472, omega: 3.2, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 25, direction: 'right', amplitude: 0.75, phaseDeg: 90, k: 0.31416, omega: 3.4, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Specimen West', startX: 42, targetX: 35, tolerance: 3.4, calmThreshold: 0.24, holdRequired: 1.85 },
      { id: 'p2', label: 'Specimen East', startX: 58, targetX: 65, tolerance: 3.4, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 0.95, phase: 0 },
      { amplitude: 0.4, phase: 220 }
    ]
  }),

  defineLevel({
    id: 18,
    name: 'Thermal Deadline',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Stabilize the chamber before the 34-second thermal containment countdown expires.',
    parTime: 24,
    parMoves: 7,
    timeLimit: 34,
    emitters: [
      { id: 'd1', label: 'Thermal Surge α', isDisturbance: true, x: 12, direction: 'full', amplitude: 1.15, phaseDeg: 70, k: 0.22, omega: 3.3 },
      { id: 'd2', label: 'Thermal Surge β', isDisturbance: true, x: 88, direction: 'full', amplitude: 0.9, phaseDeg: 305, k: -0.26, omega: 3.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 12, direction: 'full', amplitude: 0.7, phaseDeg: 70, k: 0.22, omega: 3.3, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 88, direction: 'full', amplitude: 0.9, phaseDeg: 305, k: -0.26, omega: 3.5, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Ginkgo Spore', startX: 54, targetX: 50, tolerance: 3.4, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.15, phase: 250 },
      { phase: 125 }
    ]
  }),

  defineLevel({
    id: 19,
    name: 'Phase-Locked Canopy',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Neutralize three directional waves under both move (10) and time (48s) constraints.',
    parTime: 36,
    parMoves: 7,
    moveLimit: 10,
    timeLimit: 48,
    emitters: [
      { id: 'd1', label: 'Canopy α', isDisturbance: true, x: 8, direction: 'right', amplitude: 1.1, phaseDeg: 25, k: 0.20, omega: 3.0 },
      { id: 'd2', label: 'Canopy β', isDisturbance: true, x: 92, direction: 'left', amplitude: 1.0, phaseDeg: 160, k: 0.24, omega: 3.2 },
      { id: 'd3', label: 'Harmonic γ', isDisturbance: true, x: 50, direction: 'radial', amplitude: 0.85, phaseDeg: 80, k: 0.28, omega: 3.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 8, direction: 'right', amplitude: 0.6, phaseDeg: 0, k: 0.20, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 92, direction: 'left', amplitude: 0.6, phaseDeg: 0, k: 0.24, omega: 3.2, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 50, direction: 'radial', amplitude: 0.85, phaseDeg: 0, k: 0.28, omega: 3.5, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Canopy Heart', startX: 46, targetX: 50, tolerance: 2.8, calmThreshold: 0.18, holdRequired: 1.9 }
    ],
    solution: [
      { amplitude: 1.1, phase: 205 },
      { amplitude: 1.0, phase: 340 },
      { phase: 260 }
    ]
  }),

  defineLevel({
    id: 20,
    name: 'Grand Herbarium Resonance',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Master four emitters, baffled wave paths, moving shutters, and twin specimens before containment closes.',
    parTime: 50,
    parMoves: 12,
    moveLimit: 16,
    timeLimit: 65,
    obstacles: [
      { id: 'b1', x: 15, width: 4, attenuation: 0.5, oscillateAmp: 0 },
      { id: 'b2', x: 50, width: 3.5, attenuation: 0, oscillateAmp: 3.5, oscillateSpeed: 1.4, blocksPayload: true }
    ],
    emitters: [
      { id: 'd1', label: 'Carrier Wave', isDisturbance: true, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.10472, omega: 3.2 },
      { id: 'd2', label: 'West Surge', isDisturbance: true, x: 5, direction: 'right', amplitude: 1.2, phaseDeg: 30, k: 0.31416, omega: 3.4 },
      { id: 'd3', label: 'East Surge', isDisturbance: true, x: 95, direction: 'left', amplitude: 0.85, phaseDeg: 90, k: 0.22, omega: 3.1 },
      { id: 'd4', label: 'Apex Modulator', isDisturbance: true, x: 50, direction: 'radial', amplitude: 0.75, phaseDeg: 145, k: 0.26, omega: 3.6 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 0.6, phaseDeg: 180, k: -0.10472, omega: 3.2, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 25, direction: 'right', amplitude: 0.9, phaseDeg: 0, k: 0.31416, omega: 3.4, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 95, direction: 'left', amplitude: 0.5, phaseDeg: 0, k: 0.22, omega: 3.1, lockAmplitude: false },
      { id: 'e4', label: 'Emitter D', isDisturbance: false, x: 50, direction: 'radial', amplitude: 0.75, phaseDeg: 0, k: 0.26, omega: 3.6, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Specimen Alpha', startX: 41, targetX: 35, tolerance: 3.2, calmThreshold: 0.22, holdRequired: 1.9 },
      { id: 'p2', label: 'Specimen Omega', startX: 59, targetX: 65, tolerance: 3.2, calmThreshold: 0.22, holdRequired: 1.9 }
    ],
    solution: [
      { amplitude: 1.0, phase: 0 },
      { amplitude: 0.6, phase: 210 },
      { amplitude: 0.85, phase: 270 },
      { phase: 325 }
    ]
  })
];
