import { DIFFICULTY } from '../config/constants.js';

/**
 * Metadata registry for all 20 Herbarium Interferometer chambers.
 * Full wave-field parameters are attached by the level builder in Phase 5.
 */
export const LEVEL_METADATA = [
  { id: 1, code: 'CHAMBER 01', name: 'Quiet the Fern Ripple', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Invert emitter phase by 180° to cancel a single disturbance wave.' },
  { id: 2, code: 'CHAMBER 02', name: 'Amplitude Equilibrium', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Match both amplitude and opposing phase to calm the spore basin.' },
  { id: 3, code: 'CHAMBER 03', name: 'Spatial Phase Offset', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Compensate for emitter offset distance along the optical chamber.' },
  { id: 4, code: 'CHAMBER 04', name: 'Node Trapping', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Shift the destructive node to guide the off-center specimen home.' },
  { id: 5, code: 'CHAMBER 05', name: 'First Specimen Lock', difficulty: DIFFICULTY.FUNDAMENTAL, summary: 'Combine cancellation and directional pressure for full centering.' },
  { id: 6, code: 'CHAMBER 06', name: 'Dual Emitter Matrix', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Coordinate two opposing emitters to cancel asymmetric drift.' },
  { id: 7, code: 'CHAMBER 07', name: 'Cross-Phase Resonance', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Balance quadrature disturbance waves with dual phase tuning.' },
  { id: 8, code: 'CHAMBER 08', name: 'Drifting Orchid Spore', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Stabilize a specimen oscillating under gentle chamber current.' },
  { id: 9, code: 'CHAMBER 09', name: 'Locked Gain Protocol', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Emitter gain is hardware-locked; solve purely via phase geometry.' },
  { id: 10, code: 'CHAMBER 10', name: 'Bifurcated Sanctuary', difficulty: DIFFICULTY.INTERMEDIATE, summary: 'Create a narrow calm pocket between two high-energy wave crests.' },
  { id: 11, code: 'CHAMBER 11', name: 'Harmonic Modulation', difficulty: DIFFICULTY.ADVANCED, summary: 'Counteract a dual-frequency ripple pulse in real time.' },
  { id: 12, code: 'CHAMBER 12', name: 'Baffle Shadow', difficulty: DIFFICULTY.ADVANCED, summary: 'Account for a moving botanical glass baffle attenuating wave paths.' },
  { id: 13, code: 'CHAMBER 13', name: 'Twin Specimen Cradle', difficulty: DIFFICULTY.ADVANCED, summary: 'Form two simultaneous interference nodes to center dual payloads.' },
  { id: 14, code: 'CHAMBER 14', name: 'Calibration Budget', difficulty: DIFFICULTY.ADVANCED, summary: 'Reach equilibrium within a strict move allowance.' },
  { id: 15, code: 'CHAMBER 15', name: 'Micro-Tolerance Node', difficulty: DIFFICULTY.ADVANCED, summary: 'Center a sensitive moss core inside a razor-thin equilibrium band.' },
  { id: 16, code: 'CHAMBER 16', name: 'Tri-Beam Conservatory', difficulty: DIFFICULTY.EXPERT, summary: 'Synthesize three emitters against multi-source interference.' },
  { id: 17, code: 'CHAMBER 17', name: 'Oscillating Shutter', difficulty: DIFFICULTY.EXPERT, summary: 'Center two specimens across twin oscillating attenuation shutters.' },
  { id: 18, code: 'CHAMBER 18', name: 'Thermal Deadline', difficulty: DIFFICULTY.EXPERT, summary: 'Stabilize the chamber before bio-containment timer expiration.' },
  { id: 19, code: 'CHAMBER 19', name: 'Phase-Locked Canopy', difficulty: DIFFICULTY.EXPERT, summary: 'Resolve high-frequency harmonics across three emitters under move limits.' },
  { id: 20, code: 'CHAMBER 20', name: 'Grand Herbarium Resonance', difficulty: DIFFICULTY.EXPERT, summary: 'Master four emitters, moving baffles, dual payloads, and time pressure.' }
];
