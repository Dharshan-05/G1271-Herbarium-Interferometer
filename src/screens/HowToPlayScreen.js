import { SCREENS } from '../config/constants.js';

/**
 * Interactive How-To-Play screen explaining wave superposition, amplitude, phase,
 * and payload centering with a live interactive interference sandbox.
 */
export class HowToPlayScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.sandboxPhaseDeg = 45;
    this.sandboxAmp = 0.6;
  }

  mount(root) {
    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-help-back" class="btn btn-sm" type="button">Back to Menu</button>
            <div>
              <h1 class="screen-heading">Interferometer Field Guide</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Learn wave cancellation, phase inversion, and specimen centering.</p>
            </div>
          </div>
          <button id="btn-start-guided" class="btn btn-primary" type="button">Start Guided Chamber 01</button>
        </header>

        <div class="tutorial-grid">
          <section class="panel-glass" style="padding:1.25rem;display:flex;flex-direction:column;gap:0.9rem;">
            <div class="control-header">
              <h2 class="section-heading">Interactive Cancellation Sandbox</h2>
              <span id="sandbox-status" class="badge badge-amber">Active Ripple</span>
            </div>
            <canvas id="sandbox-canvas" class="menu-preview-canvas" width="560" height="240"></canvas>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.75rem;">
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
                  <span id="sandbox-amp-val" class="font-mono">0.60</span>
                </span>
                <input id="sandbox-amp" class="input-range" type="range" min="0" max="1.5" step="0.05" value="0.6" />
              </label>
            </div>
            <p class="muted-copy" style="font-size:0.84rem;">
              Try matching the reference amber wave (<strong>A = 1.00</strong>) with opposite phase
              (<strong>φ = 180°</strong>) to flatten the neon resultant wave.
            </p>
          </section>

          <aside class="panel-metallic" style="padding:1.25rem;display:flex;flex-direction:column;gap:1rem;">
            <div>
              <h2 class="section-heading">1. Wave Interference</h2>
              <p class="muted-copy">
                Multiple waves traveling through the botanical basin add together point-by-point:
                <code class="font-mono">y = y₁ + y₂</code>. Crests meeting crests amplify (constructive); crests meeting troughs cancel (destructive).
              </p>
            </div>
            <div class="hairline-divider"></div>
            <div>
              <h2 class="section-heading">2. Amplitude &amp; Phase</h2>
              <p class="muted-copy">
                <strong>Amplitude (A)</strong> sets wave height. <strong>Phase (φ)</strong> shifts the wave horizontally by up to 360° (2π rad). Shifting by 180° inverts crests into troughs.
              </p>
            </div>
            <div class="hairline-divider"></div>
            <div>
              <h2 class="section-heading">3. Payload Centering</h2>
              <p class="muted-copy">
                High-amplitude ripples exert acoustic radiation pressure that pushes specimens out of equilibrium. Form a calm destructive node inside the amber target zone and hold steady to lock containment.
              </p>
            </div>
            <div class="hairline-divider"></div>
            <div>
              <h2 class="section-heading">4. Precision Controls</h2>
              <p class="muted-copy">
                Drag phase dials, adjust sliders, or use keyboard arrows (<code class="font-mono">←/→</code> for phase, <code class="font-mono">↑/↓</code> for amplitude, <code class="font-mono">1–4</code> to switch emitters, <code class="font-mono">Esc</code> to pause).
              </p>
            </div>
          </aside>
        </div>
      </div>
    `;

    this.bindEvents(root);
    this.startSandboxLoop(root);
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

  startSandboxLoop(root) {
    const canvas = root.querySelector('#sandbox-canvas');
    const statusBadge = root.querySelector('#sandbox-status');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = (ms) => {
      const reduced = this.store.get().settings.reducedMotion;
      const t = reduced ? 0 : ms * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      const mid = h * 0.5;
      const phi = (this.sandboxPhaseDeg * Math.PI) / 180;

      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(124, 214, 174, 0.16)';
      ctx.beginPath();
      ctx.moveTo(16, mid);
      ctx.lineTo(w - 16, mid);
      ctx.stroke();

      // Reference disturbance: A=1.0, phi=0
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 16; x <= w - 16; x += 3) {
        const u = (x - 16) / (w - 32);
        const y = mid - Math.sin(u * 12 - t * 3) * 42;
        if (x === 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Player emitter wave
      ctx.strokeStyle = 'rgba(41, 242, 255, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 16; x <= w - 16; x += 3) {
        const u = (x - 16) / (w - 32);
        const y = mid - this.sandboxAmp * Math.sin(u * 12 - t * 3 + phi) * 42;
        if (x === 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Resultant wave
      let peakResidual = 0;
      ctx.strokeStyle = '#2EFF96';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = 16; x <= w - 16; x += 3) {
        const u = (x - 16) / (w - 32);
        const yRef = Math.sin(u * 12 - t * 3);
        const yUser = this.sandboxAmp * Math.sin(u * 12 - t * 3 + phi);
        const sum = yRef + yUser;
        peakResidual = Math.max(peakResidual, Math.abs(sum));
        const y = mid - sum * 42;
        if (x === 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (statusBadge) {
        const cancelPct = Math.max(0, Math.round((1 - peakResidual) * 100));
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
