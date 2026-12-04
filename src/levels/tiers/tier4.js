import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 16–20: Advanced Laboratory
 */
export const TIER_4_LEVELS = [
  defineLevel({
    id: 16,
    name: 'Frequency Storm',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Tune frequency (k), amplitude, and phase on three emitters to quell a modulated storm.',
    parTime: 44,
    parMoves: 10,
    emitters: [
      { id: 'd1', label: 'Pulsed α', isDisturbance: true, x: 20, y: 26, waveColor: 'violet', amplitude: 1.0, phaseDeg: 20, k: 0.20, omega: 2.9, modulationDepth: 0.18, modulationFreq: 1.3 },
      { id: 'd2', label: 'Storm β', isDisturbance: true, x: 80, y: 26, waveColor: 'amber', amplitude: 0.85, phaseDeg: 140, k: 0.28, omega: 3.5 },
      { id: 'd3', label: 'Storm γ', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 0.75, phaseDeg: 260, k: 0.34, omega: 4.1 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 74, waveColor: 'blue', amplitude: 0.5, phaseDeg: 0, k: 0.16, omega: 2.9, lockAmplitude: false, lockFrequency: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 20, y: 74, waveColor: 'cyan', amplitude: 0.5, phaseDeg: 0, k: 0.28, omega: 3.5, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 80, y: 50, waveColor: 'emerald', amplitude: 0.5, phaseDeg: 0, k: 0.34, omega: 4.1, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Quantum Bloom', species: 'quantum', startX: 53, startY: 50, targetX: 50, targetY: 50, targetRadius: 5.5, calmThreshold: 0.25, holdRequired: 1.85 }
    ],
    solution: [
      { frequency: 0.20, amplitude: 1.0, phase: 200 },
      { amplitude: 0.85, phase: 320 },
      { amplitude: 0.75, phase: 80 }
    ]
  }),

  defineLevel({
    id: 17,
    name: 'Split Resonance',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Stabilize two separated botanical specimens simultaneously using vertical wave symmetry.',
    parTime: 38,
    parMoves: 8,
    emitters: [
      // Vertically symmetric across y=50 => cancelling d1(30,24) with e1(30,76) cancels at BOTH (30,50) AND (70,50)!
      { id: 'd1', label: 'West Surge', isDisturbance: true, x: 30, y: 24, waveColor: 'violet', amplitude: 1.05, phaseDeg: 35, k: 0.20, omega: 3.0 },
      { id: 'd2', label: 'East Surge', isDisturbance: true, x: 70, y: 24, waveColor: 'amber', amplitude: 0.95, phaseDeg: 150, k: 0.28, omega: 3.7 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 30, y: 76, waveColor: 'blue', amplitude: 0.55, phaseDeg: 0, k: 0.20, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 70, y: 76, waveColor: 'cyan', amplitude: 0.55, phaseDeg: 0, k: 0.28, omega: 3.7, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Specimen West', species: 'fern', startX: 28, startY: 52, targetX: 30, targetY: 50, targetRadius: 5.5, calmThreshold: 0.24, holdRequired: 1.8 },
      { id: 's2', name: 'Specimen East', species: 'orchid', startX: 72, startY: 48, targetX: 70, targetY: 50, targetRadius: 5.5, calmThreshold: 0.24, holdRequired: 1.8 }
    ],
    solution: [
      { amplitude: 1.05, phase: 215 },
      { amplitude: 0.95, phase: 330 }
    ]
  }),

  defineLevel({
    id: 18,
    name: 'Quantum Bloom',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Stabilize the Quantum Bloom within the 36-second thermal containment deadline.',
    parTime: 24,
    parMoves: 7,
    timeLimit: 36,
    emitters: [
      { id: 'd1', label: 'Thermal α', isDisturbance: true, x: 18, y: 50, waveColor: 'violet', amplitude: 1.15, phaseDeg: 70, k: 0.22, omega: 3.2 },
      { id: 'd2', label: 'Thermal β', isDisturbance: true, x: 50, y: 18, waveColor: 'amber', amplitude: 0.9, phaseDeg: 305, k: 0.28, omega: 4.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 82, y: 50, waveColor: 'blue', amplitude: 0.7, phaseDeg: 70, k: 0.22, omega: 3.2, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 50, y: 82, waveColor: 'cyan', amplitude: 0.9, phaseDeg: 305, k: 0.28, omega: 4.5, lockAmplitude: true, lockReason: 'Emitter B gain locked at 90% under thermal emergency.' }
    ],
    specimens: [
      { id: 's1', name: 'Quantum Bloom', species: 'quantum', startX: 53, startY: 48, targetX: 50, targetY: 50, targetRadius: 5.4, calmThreshold: 0.22, holdRequired: 1.8 }
    ],
    solution: [
      { amplitude: 1.15, phase: 250 },
      { phase: 125 }
    ]
  }),

  defineLevel({
    id: 19,
    name: 'The Unstable Ecosystem',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Lock twin specimens past an oscillating central shutter under 10-move and 48s limits.',
    parTime: 34,
    parMoves: 7,
    moveLimit: 10,
    timeLimit: 48,
    obstacles: [
      { id: 'b1', x: 50, y: 50, width: 4.5, height: 20, attenuation: 0, oscillateAxis: 'y', oscillateAmp: 12, oscillateSpeed: 1.3, blocksPayload: true }
    ],
    emitters: [
      { id: 'd1', label: 'Canopy α', isDisturbance: true, x: 30, y: 22, waveColor: 'violet', amplitude: 1.1, phaseDeg: 25, k: 0.20, omega: 3.0 },
      { id: 'd2', label: 'Canopy β', isDisturbance: true, x: 70, y: 22, waveColor: 'amber', amplitude: 0.95, phaseDeg: 160, k: 0.26, omega: 3.8 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 30, y: 78, waveColor: 'blue', amplitude: 0.6, phaseDeg: 0, k: 0.20, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 70, y: 78, waveColor: 'cyan', amplitude: 0.95, phaseDeg: 0, k: 0.26, omega: 3.8, lockAmplitude: true, lockReason: 'Emitter B gain locked at 95% to prevent barrier overload.' }
    ],
    specimens: [
      { id: 's1', name: 'Specimen West', species: 'moss', startX: 28, startY: 52, targetX: 30, targetY: 50, targetRadius: 5.2, calmThreshold: 0.22, holdRequired: 1.85 },
      { id: 's2', name: 'Specimen East', species: 'lotus', startX: 72, startY: 48, targetX: 70, targetY: 50, targetRadius: 5.2, calmThreshold: 0.22, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.1, phase: 205 },
      { phase: 340 }
    ]
  }),

  defineLevel({
    id: 20,
    name: 'The Final Interferometer',
    difficulty: DIFFICULTY.EXPERT,
    summary: 'Master four emitters, twin glass baffles, and dual specimens before 65s expires.',
    parTime: 48,
    parMoves: 10,
    moveLimit: 16,
    timeLimit: 65,
    obstacles: [
      { id: 'b1', x: 50, y: 26, width: 16, height: 5, attenuation: 0.5 },
      { id: 'b2', x: 50, y: 50, width: 4, height: 18, attenuation: 0, oscillateAxis: 'y', oscillateAmp: 11, oscillateSpeed: 1.4, blocksPayload: true }
    ],
    emitters: [
      { id: 'd1', label: 'West Carrier', isDisturbance: true, x: 30, y: 22, waveColor: 'violet', amplitude: 1.1, phaseDeg: 30, k: 0.20, omega: 3.0 },
      { id: 'd2', label: 'East Carrier', isDisturbance: true, x: 70, y: 22, waveColor: 'amber', amplitude: 0.95, phaseDeg: 110, k: 0.27, omega: 3.7 },
      { id: 'd3', label: 'Center Pulse', isDisturbance: true, x: 50, y: 14, waveColor: 'violet', amplitude: 0.9, phaseDeg: 200, k: 0.24, omega: 4.3 },
      { id: 'd4', label: 'Sub-Harmonic', isDisturbance: true, x: 50, y: 86, waveColor: 'amber', amplitude: 0.5, phaseDeg: 145, k: 0.16, omega: 2.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 30, y: 78, waveColor: 'blue', amplitude: 0.6, phaseDeg: 0, k: 0.20, omega: 3.0, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 70, y: 78, waveColor: 'cyan', amplitude: 0.6, phaseDeg: 0, k: 0.27, omega: 3.7, lockAmplitude: false },
      { id: 'e3', label: 'Emitter C', isDisturbance: false, x: 50, y: 86, waveColor: 'emerald', amplitude: 0.85, phaseDeg: 0, k: 0.24, omega: 4.3, lockAmplitude: false },
      { id: 'e4', label: 'Emitter D', isDisturbance: false, x: 50, y: 14, waveColor: 'blue', amplitude: 1.0, phaseDeg: 0, k: 0.16, omega: 2.5, lockAmplitude: true, lockReason: 'Emitter D gain locked at 100% (50% after baffle shadow).' }
    ],
    specimens: [
      { id: 's1', name: 'Specimen Alpha', species: 'orchid', startX: 28, startY: 52, targetX: 30, targetY: 50, targetRadius: 5.2, calmThreshold: 0.28, holdRequired: 1.85 },
      { id: 's2', name: 'Specimen Omega', species: 'quantum', startX: 72, startY: 48, targetX: 70, targetY: 50, targetRadius: 5.2, calmThreshold: 0.28, holdRequired: 1.85 }
    ],
    solution: [
      { amplitude: 1.1, phase: 210 },
      { amplitude: 0.95, phase: 290 },
      { amplitude: 0.45, phase: 20 },
      { phase: 325 }
    ]
  })
];
