# Architecture — G1271 Herbarium Interferometer

## Layered Module Structure

```text
src/
├── config/          Constants, screen/overlay enums, physics & storage defaults
├── core/            EventBus (pub/sub), StateStore (reactive state), SceneManager
├── physics/         WaveMath, Emitter, Obstacle, Payload, ScoringEngine, SimulationEngine
├── levels/          levelSchema, levelCatalog, tier1..tier4 (20 chambers), levels loader
├── render/          WaveFieldRenderer, EntityRenderer, ChamberRenderer
├── fx/              ParticleSystem (bounded pool for cancellation sparks & bursts)
├── audio/           AudioEngine (Web Audio routing), LabAmbience, SoundEffects
├── persistence/     SaveSystem (schema v1, sanitization & corruption recovery)
├── progression/     ProgressionManager, achievementsCatalog, AchievementSystem
├── ui/              BotanicalBackdrop, EmitterControlDeck, InputController, ToastManager, Icons
├── screens/         MainMenu, LevelSelect, Gameplay, Settings, Achievements, HowToPlay + Overlays
└── styles/          reset, tokens, typography, surfaces, controls, screens, responsive
```

## Wave Physics Model

Each emitter $j$ contributes displacement:

$$y_j(x, t) = A_j \cdot \tau_j(x, t) \cdot \sin\big(k_j \cdot s_j(x) - \omega_j t + \phi_j\big)$$

- `s_j(x)` handles `full`, `right`, `left`, and `radial` propagation modes.
- `tau_j(x, t)` attenuates amplitude across any intermediate `Obstacle` baffles.
- `computeRmsAmplitude` evaluates 12-point cycle quadrature to detect constructive antinodes vs destructive nodes.
- `computeWaveForcesAt` computes acoustic radiation trap force ($-G_{\text{rad}} \frac{\partial}{\partial x} A_{\text{rms}}^2$) and directional wave drift.
- Each `Payload` stabilizes when `|x - targetX| <= tolerance` and `localRms <= calmThreshold` continuously for `holdRequired` seconds.

## Persistence Schema (v1)

Stored in `localStorage` under `g1271_herbarium_interferometer_save`:
- `schemaVersion`: `1`
- `settings`: `{ masterVolume, musicVolume, sfxVolume, muted, graphicsQuality, reducedMotion }`
- `progress`: `{ unlockedLevel, completedLevels, achievements, stats }`

`SaveSystem.sanitize()` validates types, clamps numeric bounds, and falls back gracefully on malformed JSON without crashing startup.
