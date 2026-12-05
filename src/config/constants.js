/**
 * Core configuration constants, screen identifiers, physics bounds, and schema metadata
 * for G1271 - Herbarium Interferometer.
 */

export const GAME_META = Object.freeze({
  id: 'G1271',
  title: 'HERBARIUM INTERFEROMETER',
  subtitle: 'Botanical Wave Interference & Specimen Stabilization Lab',
  version: '1.0.0',
  totalLevels: 20
});

export const SCREENS = Object.freeze({
  MAIN_MENU: 'main-menu',
  LEVEL_SELECT: 'level-select',
  CHAMBER_INTRO: 'chamber-intro',
  GAMEPLAY: 'gameplay',
  CAMPAIGN_COMPLETE: 'campaign-complete',
  SETTINGS: 'settings',
  ACHIEVEMENTS: 'achievements',
  HOW_TO_PLAY: 'how-to-play'
});

export const OVERLAYS = Object.freeze({
  NONE: 'none',
  PAUSE: 'pause',
  LEVEL_COMPLETE: 'level-complete',
  GAME_OVER: 'game-over',
  RESET_CONFIRM: 'reset-confirm'
});

export const DIFFICULTY = Object.freeze({
  FUNDAMENTAL: 'Fundamental',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  EXPERT: 'Expert'
});

export const PHYSICS_DEFAULTS = Object.freeze({
  domainLength: 100, // Normalized interferometer chamber axis [0..100]
  sampleCount: 220, // Spatial resolution for wave evaluation & gradient forces
  fixedDt: 1 / 60, // Fixed physics timestep (seconds)
  maxDeltaTime: 0.05,
  defaultWaveNumber: 0.28, // Spatial frequency k (rad / unit)
  defaultAngularFreq: 3.4, // Temporal angular frequency omega (rad / s)
  radiationForceGain: 28.0, // Acoustic radiation pressure constant
  travelingDriftGain: 4.5, // Net directional momentum drift gain
  viscousDamping: 4.2, // Botanical fluid damping coefficient
  maxVelocity: 36.0,
  stabilizationHoldRequired: 1.85, // Seconds required in calm target equilibrium
  phaseStepDeg: 5,
  ampStep: 0.05
});

export const STORAGE_CONFIG = Object.freeze({
  storageKey: 'g1271_herbarium_interferometer_save',
  schemaVersion: 1
});

export const GRAPHICS_QUALITY = Object.freeze({
  HIGH: 'high',
  BALANCED: 'balanced',
  LOW: 'low'
});

export const DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 0.8,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: GRAPHICS_QUALITY.HIGH,
  reducedMotion: false,
  fineStepMode: false,
  showControlHints: true
});
