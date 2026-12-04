# Architecture — G1271 Herbarium Interferometer

## Layered Module Structure

```text
src/
├── config/          Constants, 11-screen & overlay enums, physics & storage defaults
├── core/            EventBus (pub/sub), StateStore (reactive state), SceneManager
├── physics/         SpatialWaveMath, Emitter, Obstacle, Specimen, ScoringEngine, SimulationEngine
├── levels/          levelSchema, levelCatalog, tier1..tier4 (20 spatial chambers), levels loader
├── render/          SpatialWaveRenderer (2D intensity field + rings), BotanicalSpecimenRenderer
├── fx/              ParticleSystem (bounded pool for 2D cancellation sparks & lock bursts)
├── audio/           AudioEngine (Web Audio routing), LabAmbience, SoundEffects
├── persistence/     SaveSystem (schema v1, sanitization & corruption recovery)
├── progression/     ProgressionManager, achievementsCatalog, AchievementSystem
├── ui/              BotanicalBackdrop, EmitterControlDeck, InputController, ToastManager, Icons
├── screens/         MainMenu, LevelSelect, ChamberIntro, Gameplay, Settings, Achievements, HowToPlay + Overlays
└── styles/          reset, tokens, typography, surfaces, controls, screens, responsive
```

## 2D Spatial Wave Physics Model

Each emitter $i$ placed at 2D arena coordinate $(x_i, y_i) \in [0, 100]^2$ generates a radial wave:

$$W_i(x, y, t) = A_i \cdot D(r_i) \cdot \tau_i(x, y, t) \cdot \sin\big(k_i r_i - \omega_i t + \phi_i\big)$$

- $r_i = \sqrt{(x - x_i)^2 + (y - y_i)^2}$ is Euclidean radial distance.
- $D(r_i) = \frac{1}{1 + \alpha r_i}$ is the numerically stable distance attenuation factor.
- $\tau_i(x, y, t) \in [0, 1]$ computes 2D Liang-Barsky ray attenuation across intermediate `Obstacle` baffles.
- `computeTargetRegionRms` evaluates cycle-averaged RMS intensity across a 9-point disc inside the specimen target region.
- `computeSpatialRadiationForce` drives 2D specimen motion away from high-energy crests toward calm destructive interference nodes.
- `SimulationEngine` supports fixed-timestep stepping, discrete calibration Undo history (`undo()`), and explicit `submitSolution()` lock validation alongside continuous hold stabilization.

## Persistence Schema (v1)

Stored in `localStorage` under `g1271_herbarium_interferometer_save`:
- `schemaVersion`: `1`
- `settings`: `{ masterVolume, musicVolume, sfxVolume, muted, graphicsQuality, reducedMotion }`
- `progress`: `{ unlockedLevel, completedLevels, achievements, stats }`
