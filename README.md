# G1271 – HERBARIUM INTERFEROMETER

A 2D spatial botanical science puzzle game combining radial wave interference mathematics, emitter manipulation, and specimen stabilization inside a futuristic botanical laboratory.

## Features

- **Spatial 2D Radial Wave Physics**: Evaluates `W(x,y,t) = Σ A·D(r)·τ(x,y,t)·sin(kr − ωt + φ)` across multiple radial emitters, 2D attenuating obstacles, moving specimens, and area-averaged target-region RMS stability metrics.
- **20 Handcrafted 2D Chambers**:
  - **Chambers 01–05 (Foundation)**: *Quiet the Fern Ripple*, *Twin Wave Introduction*, *The Phase Garden*, *Amplitude Balance*, *The First Bloom*.
  - **Chambers 06–10 (Interference Engineering)**: *Dual Source Chamber*, *The Resonance Orchid*, *Crossing Frequencies*, *The Hidden Specimen*, *Three-Wave Balance*.
  - **Chambers 11–15 (Spatial Challenges)**: *The Crystal Lotus*, *Obstacle Garden*, *Moving Specimen*, *Resonance Corridor*, *Four Emitter Protocol*.
  - **Chambers 16–20 (Advanced Laboratory)**: *Frequency Storm*, *Split Resonance*, *Quantum Bloom*, *The Unstable Ecosystem*, *The Final Interferometer*.
- **Complete 11-Screen Interface**: Main Menu with glowing glass botanical containment cylinder, 5×4 metallic Level Select grid with live 2D field preview, Chamber Intro briefing, 3-column Spatial 2D Gameplay Arena (with Reset, Undo, and Submit), Pause, Victory, Failure, Settings, Achievements, How-To-Play 2D sandbox, and responsive tablet/mobile layouts.
- **Procedural Web Audio Engine**: Autoplay-safe AudioContext unlocking on user gesture, ambient botanical harmonic drone, and synthesized SFX with independent Master, Music, and SFX controls.
- **Reliable Persistence**: Versioned `localStorage` save schema (`v1`) preserving unlocked chambers, best scores/times, stars, achievements, and preferences.

## Local Run Instructions

```bash
npm install
npm run dev
```

Open the URL printed by Vite (default `http://localhost:5173`).

```bash
# Build & preview production bundle
npm run build
npm run preview
```

## Controls

- **Phase Dial / Slider / Buttons**: Adjust emitter phase `φ` (`0°–355°`)
- **Amplitude Slider / Buttons**: Adjust emitter amplitude (`0%–200%`)
- **Frequency / 2D Position / Canvas Drag**: Adjust frequency `k` or drag unlocked emitter pods in 2D space
- **Reset / Undo / Submit**: Revert calibration steps or submit calm target lock immediately
- **Keyboard Shortcuts**:
  - `1–4`: Switch active emitter
  - `←` / `→`: Adjust phase by `±5°` (`Shift` for `±15°`)
  - `↑` / `↓`: Adjust amplitude by `±5%` (`Shift` for `±20%`)
  - `Space`: Invert phase (`+180°`)
  - `R`: Restart chamber
  - `Esc` or `P`: Pause / Resume

## Automated Verification

```bash
npm test
python tests/e2e_navigation.py
python tests/e2e_gameplay.py
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [docs/CORRECTION_PLAN.md](./docs/CORRECTION_PLAN.md).
