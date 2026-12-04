import { SCREENS } from '../config/constants.js';
import { computeTargetRegionRms, evaluateTotalSpatialWave } from '../physics/SpatialWaveMath.js';
import { drawArenaSpecimen } from '../render/BotanicalSpecimenRenderer.js';

/**
 * Interactive How-To-Play screen matching the reference sheet:
 * Explains 2D radial wave interference, phase, amplitude, and target stabilization
 * with a live 2D spatial radial wave sandbox on the right.
 */
export class HowToPlayScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.sandboxPhaseDeg = 45;
    this.sandboxAmp = 0.65;
  }

  mount(root) {
    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-help-back" class="btn btn-sm" type="button">← Back</button>
            <div>
              <h1 class="screen-heading">HOW TO PLAY</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Master 2D radial wave cancellation and botanical specimen stabilization.</p>
            </div>
          </div>
          <button id="btn-start-guided" class="btn btn-primary" type="button">▶ NEXT · START CHAMBER 01</button>
        </header>

        <div class="tutorial-grid">
          <aside class="panel-metallic" style="padding:1.25rem;display:flex;flex-direction:column;gap:0.9rem;">
            <div>
              <h2 class="section-heading">Wave Interference</h2>
              <p class="muted-copy">
                Combine radial waves from laboratory emitters to cancel unwanted disturbances and stabilize the botanical specimen:
                <code class="font-mono">W(x,y,t) = Σ A·D(r)·sin(kr − ωt + φ)</code>
              </p>
            </div>
            <div class="hairline-divider"></div>
            <div>
              <h2 class="section-heading">1. Adjust Phase (φ)</h2>
              <p class="muted-copy">Shift wave crests into troughs. Opposite phase (180°) creates destructive interference.</p>
            </div>
            <div>
              <h2 class="section-heading">2. Adjust Amplitude (A)</h2>
              <p class="muted-copy">Match incoming disturbance intensity at the target zone to neutralize net wave energy.</p>
            </div>
            <div>
              <h2 class="section-heading">3. Stabilize Specimen</h2>
              <p class="muted-copy">Keep target-region RMS disturbance below threshold or click Submit once calm.</p>
            </div>

            <div class="hairline-divider"></div>

            <label class="control-card">
              <span class="control-header">
                <span>Emitter Phase (φ)</span>
                <span id="sandbox-phase-val" class="font-mono">45°</span>
              </span>
              <input id="sandbox-phase" class="input-range" type="range" min="0" max="360" step="5" value="45" />
            </label>

            <label class="control-card">
              <span class="control-header">
                <span>Emitter Amplitude (A)</span>
                <span id="sandbox-amp-val" class="font-mono">0.65</span>
              </span>
              <input id="sandbox-amp" class="input-range" type="range" min="0" max="1.5" step="0.05" value="0.65" />
            </label>
          </aside>

          <section class="panel-glass" style="padding:1.25rem;display:flex;flex-direction:column;gap:0.85rem;">
            <div class="control-header">
              <h2 class="section-heading">Live 2D Spatial Demonstration</h2>
              <span id="sandbox-status" class="badge badge-amber">Active Ripple</span>
            </div>
            <canvas id="sandbox-canvas" class="level-mini-canvas" style="height:320px;" width="520" height="320"></canvas>
            <p class="muted-copy" style="font-size:0.84rem;">
              Try tuning the blue Emitter on the right to <strong>Amplitude = 1.00</strong> and <strong>Phase = 180°</strong>
              to cancel the violet Disturbance on the left at the central green specimen!
            </p>
          </section>
        </div>
      </div>
    `;

    this.bindEvents(root);
    this.startSpatialSandboxLoop(root);
  }

  bindEvents(root) {
    root.querySelector('#btn-help-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelector('#btn-start-guided')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.store.patch({ currentLevelId: 1 });
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: 1, guided: true });
    });

    const phaseInput = root.querySelector('#sandbox-phase');
    const phaseLabel = root.querySelector('#sandbox-phase-val');
    phaseInput?.addEventListener('input', () => {
      this.sandboxPhaseDeg = Number(phaseInput.value);
      if (phaseLabel) phaseLabel.textContent = `${this.sandboxPhaseDeg}°`;
    });

    const ampInput = root.querySelector('#sandbox-amp');
    const ampLabel = root.querySelector('#sandbox-amp-val');
    ampInput?.addEventListener('input', () => {
      this.sandboxAmp = Number(ampInput.value);
      if (ampLabel) ampLabel.textContent = this.sandboxAmp.toFixed(2);
    });
  }

  startSpatialSandboxLoop(root) {
    const canvas = root.querySelector('#sandbox-canvas');
    const statusBadge = root.querySelector('#sandbox-status');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dummySpec = {
      species: 'fern',
      isCalm: false,
      inTargetZone: true,
      isLocked: false,
      getLockRatio: () => 0
    };

    const draw = (ms) => {
      const reduced = this.store.get().settings.reducedMotion;
      const t = reduced ? 0 : ms * 0.001;
      const w = canvas.width;
      const h = canvas.height;

      const emitters = [
        { id: 'd', isDisturbance: true, enabled: true, x: 22, y: 50, amplitude: 1.0, phaseDeg: 0, k: 0.24, omega: 3.2 },
        { id: 'e', isDisturbance: false, enabled: true, x: 78, y: 50, amplitude: this.sandboxAmp, phaseDeg: this.sandboxPhaseDeg, k: 0.24, omega: 3.2 }
      ];

      ctx.clearRect(0, 0, w, h);

      // 2D spatial field grid preview
      const cols = 64;
      const rows = 40;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r += 1) {
        const dy = ((r + 0.5) / rows) * 100;
        for (let c = 0; c < cols; c += 1) {
          const dx = ((c + 0.5) / cols) * 100;
          const val = evaluateTotalSpatialWave(emitters, dx, dy, t);
          const mag = Math.min(1, Math.abs(val) / 1.4);
          ctx.fillStyle =
            val >= 0
              ? `rgba(41, 242, 255, ${0.06 + mag * 0.44})`
              : `rgba(168, 85, 247, ${0.06 + mag * 0.44})`;
          ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
        }
      }

      const rms = computeTargetRegionRms(emitters, 50, 50, 0.4, t);
      const baseRms = computeTargetRegionRms([emitters[0]], 50, 50, 0.4, t);
      const cancelPct = Math.max(0, Math.round((1 - rms / Math.max(0.1, baseRms)) * 100));
      dummySpec.isCalm = cancelPct >= 88;

      // Target square
      ctx.strokeStyle = '#2EFF96';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - 22, h * 0.5 - 22, 44, 44);
      drawArenaSpecimen(ctx, w * 0.5, h * 0.5, dummySpec, t);

      // Emitters
      for (const em of emitters) {
        const ex = (em.x / 100) * w;
        const ey = (em.y / 100) * h;
        ctx.beginPath();
        ctx.arc(ex, ey, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#071612';
        ctx.fill();
        ctx.strokeStyle = em.isDisturbance ? '#A855F7' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (statusBadge) {
        if (cancelPct >= 90) {
          statusBadge.className = 'badge badge-neon';
          statusBadge.textContent = `Destructive Lock (${cancelPct}%)`;
        } else {
          statusBadge.className = 'badge badge-amber';
          statusBadge.textContent = `Cancellation: ${cancelPct}%`;
        }
      }

      this.rafId = window.requestAnimationFrame(draw);
    };

    this.rafId = window.requestAnimationFrame(draw);
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
