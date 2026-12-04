import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 06–10: Interference Engineering
 */
export const TIER_2_LEVELS = [
  defineLevel({
    id: 6,
    name: 'Dual Source Chamber',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Neutralize cross-chamber radial waves from opposing diagonal corners.',
    parTime: 30,
    parMoves: 8,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 25, waveColor: 'violet', amplitude: 1.1, phaseDeg: 60, k: 0.22, omega: 3.1 },
      { id: 'd2', label: 'Disturbance β', isDisturbance: true, x: 80, y: 25, waveColor: 'amber', amplitude: 0.95, phaseDeg: 150, k: 0.26, omega: 3.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 75, waveColor: 'blue', amplitude: 0.6, phaseDeg: 0, k: 0.22, omega: 3.1, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 20, y: 75, waveColor: 'cyan', amplitude: 0.6, phaseDeg: 0, k: 0.26, omega: 3.5, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Bioluminescent Seed', species: 'seed', startX: 54, startY: 50, targetX: 50, targetY: 50, targetRadius: 6.0, calmThreshold: 0.24, holdRequired: 1.8 }
    ],
    solution: [{ amplitude: 1.1, phase: 240 }, { amplitude: 0.95, phase: 330 }]
  }),

  defineLevel({
    id: 7,
    name: 'The Resonance Orchid',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Emitter A frequency is unlocked. Match k = 0.28, amplitude 115%, and phase 215°.',
    parTime: 28,
    parMoves: 6,
    emitters: [
      { id: 'd1', label: 'Orchid Ripple', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.15, phaseDeg: 35, k: 0.28, omega: 3.4 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 0.7, phaseDeg: 90, k: 0.18, omega: 3.4, lockAmplitude: false, lockFrequency: false }
    ],
    specimens: [
      { id: 's1', name: 'Luminous Orchid', species: 'orchid', startX: 53, startY: 52, targetX: 50, targetY: 50, targetRadius: 5.8, calmThreshold: 0.22, holdRequired: 1.8 }
    ],
    solution: [{ frequency: 0.28, amplitude: 1.15, phase: 215 }]
  }),

  defineLevel({
    id: 8,
    name: 'Crossing Frequencies',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Cancel orthogonal horizontal and vertical radial wave bands intersecting at center.',
    parTime: 32,
    parMoves: 8,
    emitters: [
      { id: 'd1', label: 'West Band', isDisturbance: true, x: 16, y: 50, waveColor: 'violet', amplitude: 1.0, phaseDeg: 45, k: 0.18, omega: 3.0 },
      { id: 'd2', label: 'North Band', isDisturbance: true, x: 50, y: 16, waveColor: 'amber', amplitude: 0.85, phaseDeg: 130, k: 0.30, omega: 4.1 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 84, y: 50, waveColor: 'blue', amplitude: 0.5, phaseDeg: 0, k: 0.18, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 50, y: 84, waveColor: 'cyan', amplitude: 0.5, phaseDeg: 0, k: 0.30, omega: 4.1, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Resonance Moss', species: 'moss', startX: 47, startY: 47, targetX: 50, targetY: 50, targetRadius: 5.6, calmThreshold: 0.22, holdRequired: 1.8 }
    ],
    solution: [{ amplitude: 1.0, phase: 225 }, { amplitude: 0.85, phase: 310 }]
  }),

  defineLevel({
    id: 9,
    name: 'The Hidden Specimen',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Emitter gains are locked at 85%. Triangulate phases at 135° and 225° to cancel the 120% surge.',
    parTime: 30,
    parMoves: 6,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.2, phaseDeg: 0, k: 0.24, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 0.85, phaseDeg: 25, k: 0.24, omega: 3.2, lockAmplitude: true, lockReason: 'Amplitude locked at 85% for vector triangulation.' },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 50, y: 80, waveColor: 'cyan', amplitude: 0.85, phaseDeg: 335, k: 0.24, omega: 3.2, lockAmplitude: true, lockReason: 'Amplitude locked at 85% for vector triangulation.' }
    ],
    specimens: [
      { id: 's1', name: 'Crystal Lotus', species: 'lotus', startX: 53, startY: 50, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [{ phase: 135 }, { phase: 225 }]
  }),

  defineLevel({
    id: 10,
    name: 'Three-Wave Balance',
    difficulty: DIFFICULTY.INTERMEDIATE,
    summary: 'Synchronize three hexagonal emitters around the central Resonance Moss.',
    parTime: 36,
    parMoves: 10,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.0, phaseDeg: 0, k: 0.18, omega: 2.9 },
      { id: 'd2', label: 'Disturbance β', isDisturbance: true, x: 35, y: 24, waveColor: 'amber', amplitude: 0.9, phaseDeg: 90, k: 0.24, omega: 3.3 },
      { id: 'd3', label: 'Disturbance γ', isDisturbance: true, x: 65, y: 24, waveColor: 'violet', amplitude: 0.8, phaseDeg: 210, k: 0.30, omega: 3.8 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 0.5, phaseDeg: 0, k: 0.18, omega: 2.9, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 65, y: 76, waveColor: 'cyan', amplitude: 0.5, phaseDeg: 0, k: 0.24, omega: 3.3, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 35, y: 76, waveColor: 'emerald', amplitude: 0.5, phaseDeg: 0, k: 0.30, omega: 3.8, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Resonance Moss', species: 'moss', startX: 52, startY: 52, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.0, phase: 180 },
      { amplitude: 0.9, phase: 270 },
      { amplitude: 0.8, phase: 30 }
    ]
  })
];
