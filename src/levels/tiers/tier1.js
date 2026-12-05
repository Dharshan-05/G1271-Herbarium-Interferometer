import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 01–05: Foundation
 */
export const TIER_1_LEVELS = [
  defineLevel({
    id: 1,
    name: 'Quiet the Fern Ripple',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Invert Emitter A phase to 180° to cancel the radial disturbance wave around the Fern Spore.',
    tutorialHint: 'Tutorial: Disturbance α (left) and Emitter A (right) sit equidistant from the Fern Spore. Set Emitter A Phase to 180° to cancel ripples in the green target zone!',
    parTime: 18,
    parMoves: 3,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 50, waveColor: 'red', amplitude: 1.0, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 1.0, phaseDeg: 40, k: 0.22, omega: 3.2, lockAmplitude: true, lockReason: 'Amplitude is pre-calibrated to 100% for Chamber 01 phase training.' }
    ],
    specimens: [
      { id: 's1', name: 'Fern Spore', species: 'fern', startX: 52, startY: 50, targetX: 50, targetY: 50, targetRadius: 6.5, calmThreshold: 0.26, holdRequired: 1.6 }
    ],
    solution: [{ phase: 180 }]
  }),

  defineLevel({
    id: 2,
    name: 'Twin Wave Introduction',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Tune Emitter A (110%, 220°) and Emitter B (110%, 0°) to cancel the red Disturbance α.',
    tutorialHint: 'Tip: Combining Emitter A (220°, 110%) and Emitter B (0°, 110%) creates a net wave opposing Disturbance α (110°, 75%) at the center Fern Spore.',
    parTime: 26,
    parMoves: 6,
    emitters: [
      // Vector sum at target (50,50): 1.1*e^(i*220°) + 1.1*e^(i*0°) = 0.752*e^(i*290°), cancelled by Disturbance 0.75*e^(i*110°)
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 22, y: 30, waveColor: 'red', amplitude: 0.75, phaseDeg: 110, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 78, y: 70, waveColor: 'blue', amplitude: 0.4, phaseDeg: 80, k: 0.22, omega: 3.2, maxAmplitude: 1.5, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 22, y: 70, waveColor: 'violet', amplitude: 0.4, phaseDeg: 355, k: 0.22, omega: 3.2, maxAmplitude: 1.5, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Fern Spore', species: 'fern', startX: 48, startY: 52, targetX: 50, targetY: 50, targetRadius: 6.5, calmThreshold: 0.26, holdRequired: 1.65 }
    ],
    solution: [
      { amplitude: 1.1, phase: 220 },
      { amplitude: 1.1, phase: 0 }
    ]
  }),

  defineLevel({
    id: 3,
    name: 'The Phase Garden',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Emitter A is closer to the center than Disturbance α. Tune amplitude to 120% and phase to 330°.',
    parTime: 25,
    parMoves: 5,
    emitters: [
      // d1 r=32, e1 r=20 => D(32)/D(20) = 1.16/1.256 = 0.9236; 1.3 * 0.9236 = 1.20; k*(32-20)=2.64 rad = 151.3 deg -> 180+151=331 -> 330
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 18, y: 50, waveColor: 'violet', amplitude: 1.3, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 70, y: 50, waveColor: 'blue', amplitude: 0.7, phaseDeg: 140, k: 0.22, omega: 3.2, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Resonance Moss', species: 'moss', startX: 53, startY: 50, targetX: 50, targetY: 50, targetRadius: 6.0, calmThreshold: 0.24, holdRequired: 1.7 }
    ],
    solution: [{ amplitude: 1.2, phase: 330 }]
  }),

  defineLevel({
    id: 4,
    name: 'Amplitude Balance',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Phases are locked at 180°. Balance Amplitude across Emitter A and Emitter B to cancel the disturbance.',
    parTime: 24,
    parMoves: 5,
    emitters: [
      // d1 at (20,50) r=30 -> D=0.8065, k*30=6.60 rad. e1(80,50) & e2(50,80) also r=30 -> A1=A2=0.55 cancels A_d=1.10!
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 20, y: 50, waveColor: 'violet', amplitude: 1.1, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 80, y: 50, waveColor: 'blue', amplitude: 0.2, phaseDeg: 180, k: 0.22, omega: 3.2, lockPhase: true, lockAmplitude: false, lockReason: 'Phase locked at 180° opposition; match combined amplitude.' },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 50, y: 80, waveColor: 'cyan', amplitude: 0.2, phaseDeg: 180, k: 0.22, omega: 3.2, lockPhase: true, lockAmplitude: false, lockReason: 'Phase locked at 180° opposition; match combined amplitude.' }
    ],
    specimens: [
      { id: 's1', name: 'Bioluminescent Seed', species: 'seed', startX: 52, startY: 48, targetX: 50, targetY: 50, targetRadius: 6.2, calmThreshold: 0.24, holdRequired: 1.7 }
    ],
    solution: [{ amplitude: 0.55 }, { amplitude: 0.55 }]
  }),

  defineLevel({
    id: 5,
    name: 'The First Bloom',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Counteract two disturbance ripples to stabilize and bloom the off-center Luminous Orchid.',
    parTime: 28,
    parMoves: 6,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 18, y: 26, waveColor: 'violet', amplitude: 1.0, phaseDeg: 20, k: 0.22, omega: 3.1 },
      { id: 'd2', label: 'Disturbance β', isDisturbance: true, x: 82, y: 26, waveColor: 'amber', amplitude: 0.85, phaseDeg: 100, k: 0.26, omega: 3.5 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 18, y: 74, waveColor: 'blue', amplitude: 0.5, phaseDeg: 0, k: 0.22, omega: 3.1, lockAmplitude: false },
      { id: 'e2', label: 'Emitter B', isDisturbance: false, x: 82, y: 74, waveColor: 'cyan', amplitude: 0.5, phaseDeg: 0, k: 0.26, omega: 3.5, lockAmplitude: false }
    ],
    specimens: [
      { id: 's1', name: 'Luminous Orchid', species: 'orchid', startX: 46, startY: 53, targetX: 50, targetY: 50, targetRadius: 6.0, calmThreshold: 0.24, holdRequired: 1.75 }
    ],
    solution: [{ amplitude: 1.0, phase: 200 }, { amplitude: 0.85, phase: 280 }]
  })
];
