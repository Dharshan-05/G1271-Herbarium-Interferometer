import { DIFFICULTY } from '../config/constants.js';

/**
 * Metadata registry for all 20 spatial 2D Herbarium Interferometer chambers.
 */
export const LEVEL_METADATA = [
  { id: 1, code: 'CHAMBER 01', name: 'Quiet the Fern Ripple', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Invert Emitter A phase to 180° to cancel the radial disturbance wave around the Fern Spore.' },
  { id: 2, code: 'CHAMBER 02', name: 'Twin Wave Introduction', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Combine Emitter A and Emitter B diagonally to reach 110% opposing amplitude at 220° phase.' },
  { id: 3, code: 'CHAMBER 03', name: 'The Phase Garden', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Compensate for asymmetric radial distance attenuation and spatial phase shift.' },
  { id: 4, code: 'CHAMBER 04', name: 'Amplitude Balance', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Distribute destructive energy evenly between two corner emitters.' },
  { id: 5, code: 'CHAMBER 05', name: 'The First Bloom', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Calm dual disturbance sources to center and bloom the off-axis specimen.' },
  { id: 6, code: 'CHAMBER 06', name: 'Dual Source Chamber', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Neutralize cross-chamber radial waves from opposing corners.' },
  { id: 7, code: 'CHAMBER 07', name: 'The Resonance Orchid', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Tune wave frequency (k) and phase to match and cancel the orchid ripple.' },
  { id: 8, code: 'CHAMBER 08', name: 'Crossing Frequencies', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Isolate orthogonal low-k and high-k radial waves intersecting at center.' },
  { id: 9, code: 'CHAMBER 09', name: 'The Hidden Specimen', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Emitter gain is locked; triangulate phase vectors at ±45° opposition.' },
  { id: 10, code: 'CHAMBER 10', name: 'Three-Wave Balance', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Synchronize three hexagonal emitters around the central Resonance Moss.' },
  { id: 11, code: 'CHAMBER 11', name: 'The Crystal Lotus', difficulty: DIFFICULTY.ADVANCED, summary: 'Slide the movable emitter pod into spatial alignment for razor-thin stabilization.' },
  { id: 12, code: 'CHAMBER 12', name: 'Obstacle Garden', difficulty: DIFFICULTY.ADVANCED, summary: 'Account for the glass baffle reducing incoming disturbance by 50%.' },
  { id: 13, code: 'CHAMBER 13', name: 'Moving Specimen', difficulty: DIFFICULTY.ADVANCED, summary: 'Calm a broad interference zone around an orbiting botanical seed.' },
  { id: 14, code: 'CHAMBER 14', name: 'Resonance Corridor', difficulty: DIFFICULTY.ADVANCED, summary: 'Thread wave cancellation between twin crystal baffles within 6 moves.' },
  { id: 15, code: 'CHAMBER 15', name: 'Four Emitter Protocol', difficulty: DIFFICULTY.ADVANCED, summary: 'Coordinate all four quadrant emitters to silence multi-band waves.' },
  { id: 16, code: 'CHAMBER 16', name: 'Frequency Storm', difficulty: DIFFICULTY.EXPERT, summary: 'Match frequencies, amplitudes, and phases against modulated wave surges.' },
  { id: 17, code: 'CHAMBER 17', name: 'Split Resonance', difficulty: DIFFICULTY.EXPERT, summary: 'Stabilize two separated botanical specimens simultaneously.' },
  { id: 18, code: 'CHAMBER 18', name: 'Quantum Bloom', difficulty: DIFFICULTY.EXPERT, summary: 'Calm the Quantum Bloom under strict 36-second thermal deadline.' },
  { id: 19, code: 'CHAMBER 19', name: 'The Unstable Ecosystem', difficulty: DIFFICULTY.EXPERT, summary: 'Maintain twin specimen locks past an oscillating crystal barrier within 10 moves.' },
  { id: 20, code: 'CHAMBER 20', name: 'The Final Interferometer', difficulty: DIFFICULTY.EXPERT, summary: 'Master four emitters, baffled fields, and dual specimens in the grand finale.' }
];
