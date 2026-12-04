import { OVERLAYS, SCREENS } from '../config/constants.js';
import { LEVEL_METADATA } from '../levels/levelCatalog.js';
import { iconPause, iconReset, iconSound } from '../ui/Icons.js';

/**
 * Primary gameplay screen housing the wave simulation chamber canvas,
 * top telemetry HUD, objective banner, and emitter calibration deck.
 * Full simulation engine integration is wired in Phase 4.
 */
export class GameplayScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.levelId = 1;
    this.paused = false;
    this.onKeyDown = null;
  }

  mount(root, params = {}) {
    this.levelId = params.levelId || this.store.get().currentLevelId || 1;
    this.store.patch({ currentLevelId: this.levelId });
    this.paused = false;

    const meta = LEVEL_METADATA.find((l) => l.id === this.levelId) || LEVEL_METADATA[0];
    const { muted } = this.store.get().settings;

    root.innerHTML = `
      <div class="gameplay-shell">
        <header class="panel-glass gameplay-hud-top" aria-label="Chamber Telemetry">
          <div style="display:flex;align-items:center;gap:0.75rem;">
            <span class="badge badge-cyan">${meta.code}</span>
            <div>
              <strong style="font-size:0.98rem;">${meta.name}</strong>
              <div class="muted-copy" style="font-size:0.76rem;">${meta.difficulty}</div>
            </div>
          </div>

          <div class="hud-metrics">
            <div class="hud-metric-item">
              <span class="telemetry-label">Score</span>
              <span id="hud-score" class="telemetry-value">0</span>
            </div>
            <div class="hud-metric-item">
              <span class="telemetry-label">Cancellation</span>
              <span id="hud-cancel" class="telemetry-value" style="color:var(--accent-cyan);">0%</span>
            </div>
            <div class="hud-metric-item">
              <span class="telemetry-label">Time</span>
              <span id="hud-timer" class="telemetry-value">0.0s</span>
            </div>
            <div class="hud-metric-item">
              <span class="telemetry-label">Moves</span>
              <span id="hud-moves" class="telemetry-value">0</span>
            </div>
          </div>

          <div class="hud-actions">
            <button id="btn-hud-sound" class="btn btn-icon" type="button" aria-label="Toggle mute" title="Mute / Unmute">
              ${iconSound(muted)}
            </button>
            <button id="btn-hud-reset" class="btn btn-icon" type="button" aria-label="Reset chamber" title="Reset Chamber">
              ${iconReset()}
            </button>
            <button id="btn-hud-pause" class="btn btn-icon" type="button" aria-label="Pause simulation" title="Pause (Esc)">
              ${iconPause()}
            </button>
          </div>
        </header>

        <div class="gameplay-main">
          <div class="chamber-stage">
            <div class="panel-metallic objective-banner">
              <span id="hud-objective" style="font-size:0.88rem;">${meta.summary}</span>
              <span id="hud-lock-status" class="badge badge-amber">Calibrating...</span>
            </div>

            <div class="chamber-frame chamber-canvas-wrap">
              <canvas id="chamber-canvas" class="chamber-canvas"></canvas>
            </div>
          </div>

          <aside id="control-deck" class="panel-glass control-deck" aria-label="Emitter Controls">
            <div class="control-header">
              <h2 class="section-heading">Emitter Array</h2>
              <span class="badge badge-neon">Ready</span>
            </div>
            <div id="emitter-tabs" class="emitter-tabs"></div>
            <div id="emitter-controls-body" style="display:flex;flex-direction:column;gap:0.75rem;"></div>
          </aside>
        </div>
      </div>
    `;

    this.bindBasicEvents(root);
  }

  bindBasicEvents(root) {
    root.querySelector('#btn-hud-sound')?.addEventListener('click', (e) => {
      const nextMuted = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: nextMuted });
      e.currentTarget.innerHTML = iconSound(nextMuted);
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-hud-reset')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.restartChamber();
    });

    root.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.togglePause();
    });

    this.onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (this.store.get().activeScreen === SCREENS.GAMEPLAY) {
          this.togglePause();
        }
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
  }

  togglePause() {
    if (this.paused) {
      this.paused = false;
      this.sceneManager.closeOverlay();
    } else {
      this.paused = true;
      this.sceneManager.openOverlay(OVERLAYS.PAUSE, {
        onResume: () => {
          this.paused = false;
        },
        onRestart: () => {
          this.paused = false;
          this.restartChamber();
        }
      });
    }
  }

  restartChamber() {
    this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: this.levelId });
  }

  unmount() {
    if (this.onKeyDown) {
      window.removeEventListener('keydown', this.onKeyDown);
      this.onKeyDown = null;
    }
  }
}
