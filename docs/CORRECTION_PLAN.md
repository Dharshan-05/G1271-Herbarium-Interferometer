# Phase 0 Audit & Correction Plan (Option C: Spatial 2D Transformation)

## Existing Baseline Audit (Commit 74)

- **Architecture**: Modular Vite + ES6 Vanilla JS (`EventBus`, `StateStore`, `SceneManager`, `SaveSystem` v1, `ProgressionManager`, `AchievementSystem`, `AudioEngine`, `ParticleSystem`).
- **Existing Strengths to Preserve**:
  - Clean separation of physics, rendering, audio, persistence, and screen controllers.
  - Reliable `localStorage` save schema (`g1271_herbarium_interferometer_save`, `schemaVersion: 1`) preserving unlocked levels (including Chamber 03+ continuation data), best scores, best times, stars, achievements, and settings.
  - Autoplay-safe procedural Web Audio synthesizer and independent Master/Music/SFX gain buses.
  - All 16 baseline unit tests and Playwright navigation/gameplay tests passing.
- **Core Mismatches Identified Against Authoritative UI References & Spatial 2D Design**:
  1. Gameplay was 1D (`x in [0, 100]` oscilloscope curve) rather than a 2D spatial radial-wave laboratory arena.
  2. Wave equation lacked 2D radial distance $r_i = \sqrt{(x - x_i)^2 + (y - y_i)^2}$ and distance attenuation $D(r_i)$.
  3. Main Menu, Level Select, Chamber Intro, Victory, Failure, Achievements, and How-To-Play lacked the glowing glass specimen containment cylinder, 5x4 metallic card grid, 3-column spatial arena layout, and `Undo`/`Submit` controls shown in the reference sheet.
  4. Level progression needed alignment to the 20 spatial 2D chambers with distinct botanical specimens (`Fern Spore`, `Luminous Orchid`, `Resonance Moss`, `Crystal Lotus`, `Bioluminescent Seed`, `Quantum Bloom`).

## Correction Plan

1. **Preserve**: `EventBus`, `StateStore`, `SceneManager`, `SaveSystem` v1 key/schema, `AudioEngine`, `LabAmbience`, `SoundEffects`, and existing Chamber 01 phase-inversion pedagogy (`180°` phase cancel).
2. **Physics Upgrade**: Introduce `SpatialWaveMath.js` implementing 2D radial waves $W_i(x,y,t) = A_i D(r_i) \tau_i(x,y,t) \sin(k_i r_i - \omega_i t + \phi_i)$, 2D obstacle shadow attenuation, and area-averaged target-disc RMS disturbance measurement.
3. **Specimen & Gameplay Upgrade**: Introduce `Specimen.js`, `undo()` state history, and `submitSolution()` validation alongside continuous hold stabilization.
4. **Visual & Screen Redesign**: Build `SpatialWaveRenderer.js` (2D interference intensity buffer + concentric electric-blue/cyan/violet wavefronts) and `BotanicalSpecimenRenderer.js` (glass containment vessels + procedural glowing flora) across all 11 screens including `ChamberIntroScreen`.
5. **20-Level Spatial Catalog & Verification**: Author 20 distinct 2D chambers and verify every chamber via Node deterministic solvability tests and Playwright E2E browser suites.
