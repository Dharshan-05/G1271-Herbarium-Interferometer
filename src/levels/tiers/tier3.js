import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 11–15: Spatial Challenges
 */
export const TIER_3_LEVELS = [
  defineLevel({
    id: 11,
    name: 'The Crystal Lotus',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Phase is locked at 180°. Drag or slide Emitter A to (80, 50) to mirror the disturbance distance.',
    parTime: 30,
    parMoves: 5,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.2, phaseDeg: 0, k: 0.24, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 66, y: 34, waveColor: 'blue', amplitude: 1.2, phaseDeg: 180, k: 0.24, omega: 3.2, lockAmplitude: true, lockPhase: true, lockPosition: false, minX: 58, maxX: 90, minY: 20, maxY: 80, lockReason: 'Phase & gain locked; position Emitter A spatially to mirror Disturbance α.' }
    ],
    specimens: [
      { id: 's1', name: 'Crystal Lotus', species: 'lotus', startX: 52, startY: 50, targetX: 50, targetY: 50, targetRadius: 4.8, calmThreshold: 0.18, holdRequired: 1.9 }
    ],
    solution: [{ position: [80, 50] }]
  }),

  defineLevel({
    id: 12,
    name: 'Obstacle Garden',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'A glass baffle attenuates Disturbance α by 50% before reaching center. Tune Emitter A to 70% amplitude.',
    parTime: 30,
    parMoves: 6,
    obstacles: [
      { id: 'b1', x: 35, y: 50, width: 6, height: 34, attenuation: 0.5 }
    ],
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 18, y: 50, waveColor: 'violet', amplitude: 1.4, phaseDeg: 30, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 82, y: 50, waveColor: 'blue', amplitude: 1.2, phaseDeg: 90, k: 0.22, omega: 3.2, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Fern Spore', species: 'fern', startX: 53, startY: 50, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [{ amplitude: 0.7, phase: 210 }]
  }),

  defineLevel({
    id: 13,
    name: 'Moving Specimen',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Use North/South symmetric emitters to calm the entire horizontal orbit of the Bioluminescent Seed.',
    parTime: 32,
    parMoves: 6,
    emitters: [
      // Symmetric across y=50 so r_d(x,50) === r_e(x,50) along the entire x-orbit!
      { id: 'd1', label: 'North Surge', isDisturbance: true, x: 50, y: 16, waveColor: 'violet', amplitude: 1.15, phaseDeg: 25, k: 0.20, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, y: 84, waveColor: 'blue', amplitude: 0.65, phaseDeg: 110, k: 0.20, omega: 3.2, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Bioluminescent Seed', species: 'seed', startX: 50, startY: 50, targetX: 50, targetY: 50, orbitAmpX: 5.5, orbitAmpY: 0, orbitFreq: 0.45, targetRadius: 7.5, cradleGain: 2.6, calmThreshold: 0.24, holdRequired: 1.8 }
    ],
    solution: [{ amplitude: 1.15, phase: 205 }]
  }),

  defineLevel({
    id: 14,
    name: 'Resonance Corridor',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Neutralize twin corridor waves between crystal baffles within a strict 6-move limit.',
    parTime: 32,
    parMoves: 4,
    moveLimit: 6,
    obstacles: [
      { id: 'b1', x: 35, y: 30, width: 12, height: 6, attenuation: 0.4 },
      { id: 'b2', x: 65, y: 70, width: 12, height: 6, attenuation: 0.4 }
    ],
    emitters: [
      { id: 'd1', label: 'West Ripple', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.1, phaseDeg: 50, k: 0.20, omega: 3.0 },
      { id: 'd2', label: 'North Ripple', isDisturbance: true, x: 50, y: 18, waveColor: 'amber', amplitude: 0.9, phaseDeg: 290, k: 0.30, omega: 3.8 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 0.5, phaseDeg: 0, k: 0.20, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 50, y: 82, waveColor: 'cyan', amplitude: 0.5, phaseDeg: 0, k: 0.30, omega: 3.8, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Luminous Orchid', species: 'orchid', startX: 53, startY: 50, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [{ amplitude: 1.1, phase: 230 }, { amplitude: 0.9, phase: 110 }]
  }),

  defineLevel({
    id: 15,
    name: 'Four Emitter Protocol',
    difficulty: DIFFICULTY.ADVANCED,
    summary: 'Coordinate all four quadrant emitters to silence four overlapping frequency bands.',
    parTime: 44,
    parMoves: 12,
    emitters: [
      { id: 'd1', label: 'NW Surge', isDisturbance: true, x: 20, y: 20, waveColor: 'violet', amplitude: 0.9, phaseDeg: 10, k: 0.16, omega: 2.7 },
      { id: 'd2', label: 'NE Surge', isDisturbance: true, x: 80, y: 20, waveColor: 'amber', amplitude: 0.85, phaseDeg: 90, k: 0.21, omega: 3.2 },
      { id: 'd3', label: 'West Surge', isDisturbance: true, x: 16, y: 50, waveColor: 'violet', amplitude: 0.8, phaseDeg: 170, k: 0.26, omega: 3.7 },
      { id: 'd4', label: 'North Surge', isDisturbance: true, x: 50, y: 16, waveColor: 'amber', amplitude: 0.75, phaseDeg: 250, k: 0.32, omega: 4.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 80, waveColor: 'blue', amplitude: 0.45, phaseDeg: 0, k: 0.16, omega: 2.7, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 20, y: 80, waveColor: 'cyan', amplitude: 0.45, phaseDeg: 0, k: 0.21, omega: 3.2, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 84, y: 50, waveColor: 'emerald', amplitude: 0.45, phaseDeg: 0, k: 0.26, omega: 3.7, lockAmplitude: false },
      { id: 'e4', label: 'Emitter D', isDisturbance: false, x: 50, y: 84, waveColor: 'blue', amplitude: 0.45, phaseDeg: 0, k: 0.32, omega: 4.2, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Crystal Lotus', species: 'lotus', startX: 52, startY: 48, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.24, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 0.9, phase: 190 },
      { amplitude: 0.85, phase: 270 },
      { amplitude: 0.8, phase: 350 },
      { amplitude: 0.75, phase: 70 }
    ]
  })
];
