import { GAME_META, SCREENS } from '../config/constants.js';
import { renderEmblem } from '../ui/Icons.js';

/**
 * Main Menu screen displaying the animated interferometer chamber preview,
 * primary navigation actions, and live player progression summary.
 */
export class MainMenuScreen {
  /**
   * @param {{ sceneManager: import('../core/SceneManager.js').SceneManager, store: import('../core/StateStore.js').StateStore, eventBus: import('../core/EventBus.js').EventBus }} deps
   */
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.previewCanvas = null;
    this.unsubState = null;
  }

  mount(root) {
    const summary = this.store.getSummary();
    const continueLevel = Math.min(summary.unlockedLevel, GAME_META.totalLevels);
    const hasProgress = summary.completedCount > 0 || summary.unlockedLevel > 1;

    root.innerHTML = `
      <div class="screen-container">
        <div class="menu-layout">
          <section class="panel-glass menu-hero-panel bracketed" aria-label="Main Menu">
            <div class="menu-brand-row">
              ${renderEmblem(60)}
              <div>
                <div class="badge badge-neon">${GAME_META.id} · Botanical Physics Lab</div>
                <h1 class="lab-title" style="margin-top:0.35rem;">${GAME_META.title}</h1>
              </div>
            </div>

            <p class="muted-copy">
              Cancel unwanted chamber ripples through phase and amplitude interference,
              and guide each suspended botanical specimen into calm equilibrium.
            </p>

            <div class="hairline-divider"></div>

            <div class="menu-actions-grid">
              <button id="btn-play" class="btn btn-primary btn-full" type="button">
                Play Chamber 01
              </button>
              ${
                hasProgress
                  ? `<button id="btn-continue" class="btn btn-cyan btn-full" type="button">
                      Continue · Chamber ${String(continueLevel).padStart(2, '0')}
                    </button>`
                  : `<button id="btn-continue" class="btn btn-cyan btn-full" type="button" disabled title="Complete Chamber 01 to unlock progression">
                      Continue · No Saved Run
                    </button>`
              }
              <button id="btn-levels" class="btn" type="button">Level Selection</button>
              <button id="btn-how-to-play" class="btn" type="button">How to Play</button>
              <button id="btn-achievements" class="btn" type="button">Achievements</button>
              <button id="btn-settings" class="btn" type="button">Settings</button>
              <button id="btn-quit" class="btn btn-danger btn-full" type="button">Exit Laboratory</button>
            </div>

            <div class="menu-summary-strip" aria-label="Progression Summary">
              <div class="summary-stat">
                <span class="telemetry-label">Chambers Cleared</span>
                <span class="telemetry-value">${summary.completedCount} / ${GAME_META.totalLevels}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Stars Earned</span>
                <span class="telemetry-value">${summary.totalStars} / ${summary.maxStars}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Total Score</span>
                <span class="telemetry-value">${summary.totalScore.toLocaleString()}</span>
              </div>
            </div>
          </section>

          <aside class="panel-metallic menu-preview-panel" aria-label="Live Resonance Chamber Preview">
            <div class="control-header">
              <span class="section-heading">Live Resonance Telemetry</span>
              <span class="badge badge-cyan">φ = 180° Node</span>
            </div>
            <canvas id="menu-preview-canvas" class="menu-preview-canvas" width="520" height="290"></canvas>
            <div class="control-header">
              <span class="muted-copy" style="font-size:0.82rem;">
                Superposition model: <code class="font-mono">y(x,t) = Σ A·sin(kx − ωt + φ)</code>
              </span>
              <span class="badge badge-neon">${summary.unlockedAchievements}/14 Badges</span>
            </div>
          </aside>
        </div>
      </div>
    `;

    this.bindEvents(root, continueLevel);
    this.previewCanvas = root.querySelector('#menu-preview-canvas');
    this.startPreviewLoop();
  }

  bindEvents(root, continueLevel) {
    const clickSound = () => this.eventBus.emit('ui:click');

    root.querySelector('#btn-play')?.addEventListener('click', () => {
      clickSound();
      this.store.patch({ currentLevelId: 1 });
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: 1 });
    });

    root.querySelector('#btn-continue')?.addEventListener('click', () => {
      clickSound();
      this.store.patch({ currentLevelId: continueLevel });
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: continueLevel });
    });

    root.querySelector('#btn-levels')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-how-to-play')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.HOW_TO_PLAY);
    });

    root.querySelector('#btn-achievements')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.ACHIEVEMENTS);
    });

    root.querySelector('#btn-settings')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.SETTINGS);
    });

    root.querySelector('#btn-quit')?.addEventListener('click', () => {
      clickSound();
      this.eventBus.emit('toast:show', {
        title: 'Laboratory Session Standby',
        message: 'Progress is saved locally. You may safely close this browser tab to exit.',
        tone: 'cyan'
      });
    });
  }

  startPreviewLoop() {
    if (!this.previewCanvas) return;
    const ctx = this.previewCanvas.getContext('2d');
    const draw = (ms) => {
      const reduced = this.store.get().settings.reducedMotion;
      const t = reduced ? 0.6 : ms * 0.001;
      const w = this.previewCanvas.width;
      const h = this.previewCanvas.height;
      const midY = h * 0.5;

      ctx.clearRect(0, 0, w, h);

      // Subtle axis line
      ctx.strokeStyle = 'rgba(124, 214, 174, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, midY);
      ctx.lineTo(w - 20, midY);
      ctx.stroke();

      // Disturbance wave (coral/amber faint)
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 20; x <= w - 20; x += 3) {
        const u = (x - 20) / (w - 40);
        const y = midY - Math.sin(u * 14 - t * 2.8) * 34;
        if (x === 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Counter-phase emitter wave (cyan)
      ctx.strokeStyle = 'rgba(41, 242, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 20; x <= w - 20; x += 3) {
        const u = (x - 20) / (w - 40);
        const envelope = Math.sin(u * Math.PI);
        const y = midY - Math.sin(u * 14 - t * 2.8 + Math.PI * (0.9 + 0.1 * Math.sin(t * 0.7))) * 34 * (0.7 + 0.3 * envelope);
        if (x === 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Resultant quiet node at center (neon green)
      ctx.strokeStyle = '#2EFF96';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = 20; x <= w - 20; x += 3) {
        const u = (x - 20) / (w - 40);
        const y1 = Math.sin(u * 14 - t * 2.8) * 34;
        const envelope = Math.sin(u * Math.PI);
        const y2 = Math.sin(u * 14 - t * 2.8 + Math.PI * (0.9 + 0.1 * Math.sin(t * 0.7))) * 34 * (0.7 + 0.3 * envelope);
        const y = midY - (y1 + y2);
        if (x === 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Center specimen core
      const pulse = 1 + Math.sin(t * 2.4) * 0.08;
      ctx.beginPath();
      ctx.arc(w * 0.5, midY, 18 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(46, 255, 150, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 255, 150, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(w * 0.5, midY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F5C451';
      ctx.fill();

      this.rafId = window.requestAnimationFrame(draw);
    };
    this.rafId = window.requestAnimationFrame(draw);
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.unsubState) {
      this.unsubState();
      this.unsubState = null;
    }
  }
}
