# G1271 – HERBARIUM INTERFEROMETER

A 2D botanical science puzzle game built around real-time wave superposition, phase manipulation, destructive interference, and acoustic-optical payload centering.

## Features

- **Real Wave Superposition Physics**: Evaluates `y(x,t) = A·τ(x,t)·sin(kx − ωt + φ)` across multiple directional, radial, and standing-wave emitters, moving attenuation baffles, and acoustic radiation trap forces.
- **20 Handcrafted Chambers**:
  - **Chambers 01–05 (Fundamental)**: Phase inversion, amplitude matching, spatial phase offset, standing-wave node trapping, and first specimen lock.
  - **Chambers 06–10 (Intermediate)**: Dual emitters, overlapping wavenumbers, drifting specimens, hardware-locked gain triangulation, and narrow sanctuary nodes.
  - **Chambers 11–15 (Advanced)**: Harmonic modulation, glass baffle shadows, twin simultaneous payloads, strict move limits, and movable emitter rails.
  - **Chambers 16–20 (Expert)**: Tri-beam harmonics, oscillating collision shutters, thermal time deadlines, and the 4-emitter *Grand Herbarium Resonance* finale.
- **Complete Screen Suite**: Main Menu with live wave telemetry, 20-chamber Level Select with real waveform previews, Gameplay HUD, Pause, Level Complete, Game Over diagnostics, Settings, Achievements (14 milestones), and an interactive How-To-Play sandbox.
- **Procedural Web Audio Engine**: Autoplay-safe AudioContext unlocking on user gesture, ambient botanical harmonic drone, and synthesized interaction/cancellation/lock/victory/failure SFX with independent Master, Music, and SFX gain controls.
- **Reliable Persistence**: Versioned `localStorage` save schema (`v1`) with corruption recovery and progress reset confirmation that preserves audio/display preferences.
- **Responsive & Accessible**: Desktop, tablet, and mobile layouts with touch-friendly controls, keyboard navigation, ARIA live telemetry, reduced-motion support, and graphics quality presets.

## Local Run Instructions

### Prerequisites
- Node.js 20+ (tested on v24.8.0) and npm

### Install & Run Development Server
```bash
npm install
npm run dev
```
Open the URL printed by Vite (default `http://localhost:5173`).

### Build & Preview Production Bundle
```bash
npm run build
npm run preview
```

## Controls

- **Phase Dial / Slider / Buttons**: Adjust emitter phase `φ` (`0°–355°`)
- **Amplitude Slider / Buttons**: Adjust emitter amplitude `A`
- **Position Slider / Canvas Drag**: Slide unlocked emitters along the optical rail
- **Keyboard Shortcuts**:
  - `1–4`: Switch active player emitter
  - `←` / `→`: Adjust phase by `±5°` (hold `Shift` for `±15°`)
  - `↑` / `↓`: Adjust amplitude by `±0.05` (hold `Shift` for `±0.20`)
  - `Space`: Invert phase (`+180°`)
  - `R`: Restart chamber
  - `Esc` or `P`: Pause / Resume

## Automated Verification

```bash
# Run unit & 20-level deterministic solvability tests
npm test

# Run Playwright E2E browser suites (with production preview running on port 4173)
python tests/e2e_navigation.py
python tests/e2e_gameplay.py
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for module details.
