import { DIFFICULTY } from '../../config/constants.js';
import { defineLevel } from '../levelSchema.js';

/**
 * Chambers 01–05: Fundamentals
 * Introduces single-emitter phase inversion, amplitude matching, spatial offset,
 * acoustic node trapping, and combined cancellation + centering.
 */
export const TIER_1_LEVELS = [
  defineLevel({
    id: 1,
    name: 'Quiet the Fern Ripple',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Invert Emitter A phase to 180° to cancel the unwanted disturbance wave.',
    tutorialHint: 'Tutorial: Drag the Phase Dial or press Space / arrows to set Emitter A to φ = 180°. Opposite waves cancel out, calming the Fern Spore.',
    parTime: 18,
    parMoves: 3,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.24, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 10, direction: 'full', amplitude: 1.0, phaseDeg: 35, k: 0.24, omega: 3.2, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Fern Spore', startX: 54, targetX: 50, tolerance: 4.5, calmThreshold: 0.26, holdRequired: 1.6 }
    ],
    solution: [{ phase: 180 }]
  }),

  defineLevel({
    id: 2,
    name: 'Amplitude Equilibrium',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Match disturbance amplitude (1.35) and invert phase (225°) to restore stillness.',
    parTime: 22,
    parMoves: 4,
    emitters: [
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 12, direction: 'full', amplitude: 1.35, phaseDeg: 45, k: 0.24, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 12, direction: 'full', amplitude: 0.65, phaseDeg: 90, k: 0.24, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Moss Capsule', startX: 56, targetX: 50, tolerance: 4.2, calmThreshold: 0.25, holdRequired: 1.65 }
    ],
    solution: [{ amplitude: 1.35, phase: 225 }]
  }),

  defineLevel({
    id: 3,
    name: 'Spatial Phase Offset',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Emitter A sits offset from the disturbance origin; tune phase until troughs align.',
    parTime: 24,
    parMoves: 5,
    emitters: [
      // k * (x_p - x_d) = 0.22 * (24 - 10) = 3.08 rad (~176.5 deg) => phase ~ 180 - 176.5 ≈ 5 deg
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 10, direction: 'full', amplitude: 1.15, phaseDeg: 0, k: 0.22, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 24, direction: 'full', amplitude: 1.15, phaseDeg: 180, k: 0.22, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Lichen Pod', startX: 46, targetX: 50, tolerance: 4.2, calmThreshold: 0.25, holdRequired: 1.7 }
    ],
    solution: [{ amplitude: 1.15, phase: 5 }]
  }),

  defineLevel({
    id: 4,
    name: 'Node Trapping',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Opposing waves form a movable zero-ripple node; shift phase to pull the spore to 50.',
    parTime: 24,
    parMoves: 5,
    emitters: [
      // Standing wave: D(+k) + E(-k) at x=50 => node at x=50 when phi_e = 180
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 0, k: 0.08, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 1.0, phaseDeg: 40, k: -0.08, omega: 3.2, lockAmplitude: true }
    ],
    payloads: [
      { id: 'p1', label: 'Lotus Seed', startX: 38, targetX: 50, tolerance: 4.2, calmThreshold: 0.26, holdRequired: 1.7 }
    ],
    solution: [{ phase: 180 }]
  }),

  defineLevel({
    id: 5,
    name: 'First Specimen Lock',
    difficulty: DIFFICULTY.FUNDAMENTAL,
    summary: 'Balance amplitude and standing-wave phase to trap the off-center specimen at x = 62.',
    parTime: 26,
    parMoves: 6,
    emitters: [
      // Node at x=62: 0.08*(62-50) - phi/2 = -pi/2 => phi/2 = 0.96 + 1.5708 = 2.5308 rad => phi ≈ 290 deg
      { id: 'd1', label: 'Disturbance α', isDisturbance: true, x: 50, direction: 'full', amplitude: 1.2, phaseDeg: 0, k: 0.08, omega: 3.2 },
      { id: 'e1', label: 'Emitter A', isDisturbance: false, x: 50, direction: 'full', amplitude: 0.7, phaseDeg: 90, k: -0.08, omega: 3.2, lockAmplitude: false }
    ],
    payloads: [
      { id: 'p1', label: 'Bryophyte Core', startX: 48, targetX: 62, tolerance: 4.0, calmThreshold: 0.26, holdRequired: 1.75 }
    ],
    solution: [{ amplitude: 1.2, phase: 290 }]
  })
];
