import { OVERLAYS, SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { SimulationEngine } from '../physics/SimulationEngine.js';
import { ChamberRenderer } from '../render/ChamberRenderer.js';
import { EmitterControlDeck } from '../ui/EmitterControlDeck.js';
import { InputController } from '../ui/InputController.js';
import { iconPause, iconReset, iconSound } from '../ui/Icons.js';

/**
 * Primary gameplay screen coordinating the real-time wave interference simulation,
 * chamber canvas rendering, telemetry HUD, emitter control deck, and win/loss flow.
 */
export class GameplayScreen {
  constructor({ sceneManager, store, eventBus, particles = null }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.particles = particles;

    this.levelId = 1;
    this.guided = false;
    this.sim = null;
    this.renderer = null;
    this.controlDeck = null;
    this.inputController = null;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.selectedEmitterIdx = 0;
    this.unsubs = [];
    this.onResize = null;
    this.resizeObserver = null;
  }

  mount(root, params = {}) {
    this.levelId = params.levelId || this.store.get().currentLevelId || 1;
    this.guided = Boolean(params.guided || this.levelId === 1);
    this.selectedEmitterIdx = 0;
    this.store.patch({ currentLevelId: this.levelId, selectedEmitterIndex: 0 });

    const levelConfig = getLevelConfig(this.levelId);
    this.sim = new SimulationEngine(levelConfig, this.eventBus);
    this.eventBus.emit('sim:started', { levelId: this.levelId });

    const { muted } = this.store.get().settings;
    const movesDisplay = levelConfig.moveLimit ? `0 / ${levelConfig.moveLimit}` : '0';

    root.innerHTML = `
      <div class="gameplay-shell">
        <header class="panel-glass gameplay-hud-top" aria-label="Chamber Telemetry">
          <div style="display:flex;align-items:center;gap:0.75rem;">
            <span class="badge badge-cyan">${levelConfig.code}</span>
            <div>
              <strong style="font-size:0.98rem;">${levelConfig.name}</strong>
              <div class="muted-copy" style="font-size:0.76rem;">${levelConfig.difficulty}</div>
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
              <span class="telemetry-label">${levelConfig.timeLimit ? 'Remaining' : 'Time'}</span>
              <span id="hud-timer" class="telemetry-value">0.0s</span>
            </div>
            <div class="hud-metric-item">
              <span class="telemetry-label">Moves</span>
              <span id="hud-moves" class="telemetry-value">${movesDisplay}</span>
            </div>
          </div>

          <div class="hud-actions">
            <button id="btn-hud-sound" class="btn btn-icon" type="button" aria-label="Toggle mute" title="Mute / Unmute">
              ${iconSound(muted)}
            </button>
            <button id="btn-hud-reset" class="btn btn-icon" type="button" aria-label="Reset chamber" title="Reset Chamber (R)">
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
              <span id="hud-objective" style="font-size:0.88rem;">${levelConfig.summary}</span>
              <span id="hud-lock-status" class="badge badge-amber" aria-live="polite">Calibrating</span>
            </div>

            ${
              this.guided && levelConfig.tutorialHint
                ? `<div id="tutorial-callout" class="tutorial-callout">${levelConfig.tutorialHint}</div>`
                : ''
            }

            <div class="chamber-frame chamber-canvas-wrap">
              <canvas id="chamber-canvas" class="chamber-canvas"></canvas>
            </div>

            <div class="panel-metallic" style="padding:0.45rem 0.9rem;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;font-size:0.76rem;color:var(--text-secondary);">
              <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
                <span><span style="color:var(--accent-amber);">●</span> Disturbance</span>
                <span><span style="color:var(--accent-cyan);">●</span> Emitter</span>
                <span><span style="color:var(--accent-neon);">●</span> Resultant Wave</span>
              </div>
              <span class="font-mono">←/→ Phase · ↑/↓ Amp · Space +180° · R Reset</span>
            </div>
          </div>

          <aside id="control-deck" class="panel-glass control-deck" aria-label="Emitter Controls">
            <div class="control-header">
              <h2 class="section-heading">Emitter Array</h2>
              <span id="deck-emitter-count" class="badge badge-neon">${this.sim.getPlayerEmitters().length} Active</span>
            </div>
            <div id="emitter-tabs" class="emitter-tabs"></div>
            <div id="emitter-controls-body" style="display:flex;flex-direction:column;gap:0.75rem;"></div>
          </aside>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#chamber-canvas');
    this.renderer = new ChamberRenderer(canvas, this.store, this.particles);
    this.renderer.resize();

    this.controlDeck = new EmitterControlDeck({
      tabsEl: root.querySelector('#emitter-tabs'),
      bodyEl: root.querySelector('#emitter-controls-body'),
      getSim: () => this.sim,
      getSelectedIndex: () => this.selectedEmitterIdx,
      onSelectIndex: (idx) => {
        this.selectedEmitterIdx = idx;
        this.store.patch({ selectedEmitterIndex: idx });
        this.controlDeck.render();
      }
    });
    this.controlDeck.render();

    this.inputController = new InputController({
      canvas,
      renderer: this.renderer,
      getSim: () => this.sim,
      getSelectedIndex: () => this.selectedEmitterIdx,
      onSelectEmitter: (idx) => {
        this.selectedEmitterIdx = idx;
        this.controlDeck.render();
      },
      onSyncControls: () => {
        const em = this.sim.getPlayerEmitters()[this.selectedEmitterIdx];
        if (em) this.controlDeck.syncWidgets(em);
      },
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.restartChamber()
    });

    this.bindHudEvents(root);
    this.subscribeSimulationEvents(root);
    this.startLoop(root);
  }

  bindHudEvents(root) {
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

    this.onResize = () => this.renderer?.resize();
    window.addEventListener('resize', this.onResize);
    const wrap = root.querySelector('.chamber-canvas-wrap');
    if (wrap && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.renderer?.resize());
      this.resizeObserver.observe(wrap);
    }
  }

  subscribeSimulationEvents() {
    this.unsubs.push(
      this.eventBus.on('sim:won', (result) => {
        this.sceneManager.openOverlay(OVERLAYS.LEVEL_COMPLETE, {
          result,
          onReplay: () => this.restartChamber()
        });
      })
    );

    this.unsubs.push(
      this.eventBus.on('sim:lost', ({ reason, levelId }) => {
        this.sceneManager.openOverlay(OVERLAYS.GAME_OVER, {
          levelId,
          reason,
          onRetry: () => this.restartChamber()
        });
      })
    );
  }

  startLoop(root) {
    const scoreEl = root.querySelector('#hud-score');
    const cancelEl = root.querySelector('#hud-cancel');
    const timerEl = root.querySelector('#hud-timer');
    const movesEl = root.querySelector('#hud-moves');
    const lockBadge = root.querySelector('#hud-lock-status');
    const tutorialCallout = root.querySelector('#tutorial-callout');

    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = (now - this.lastFrameTime) * 0.001;
      this.lastFrameTime = now;

      if (this.sim && this.sim.status === 'running') {
        this.sim.update(dt);
        if (this.particles) {
          this.particles.update(dt, this.sim);
        }
      }

      if (this.sim && this.renderer) {
        this.renderer.render(this.sim, this.selectedEmitterIdx);
      }

      if (this.sim) {
        if (scoreEl) scoreEl.textContent = this.sim.liveScore.toLocaleString();
        if (cancelEl) cancelEl.textContent = `${Math.round(this.sim.cancellationPercent)}%`;
        if (timerEl) {
          if (this.sim.timeLimit !== null) {
            const rem = Math.max(0, this.sim.timeLimit - this.sim.elapsedTime);
            timerEl.textContent = `${rem.toFixed(1)}s`;
            timerEl.style.color = rem <= 8 ? 'var(--accent-coral)' : 'var(--text-primary)';
          } else {
            timerEl.textContent = `${this.sim.elapsedTime.toFixed(1)}s`;
          }
        }
        if (movesEl) {
          movesEl.textContent = this.sim.moveLimit
            ? `${this.sim.moves} / ${this.sim.moveLimit}`
            : `${this.sim.moves}`;
        }
        if (lockBadge) {
          const allCalm = this.sim.payloads.every((p) => p.inTargetZone && p.isCalm);
          if (this.sim.status === 'won') {
            lockBadge.className = 'badge badge-neon';
            lockBadge.textContent = 'Equilibrium Locked';
          } else if (allCalm) {
            const avgRatio =
              this.sim.payloads.reduce((s, p) => s + p.getLockRatio(), 0) /
              this.sim.payloads.length;
            lockBadge.className = 'badge badge-cyan';
            lockBadge.textContent = `Locking ${Math.round(avgRatio * 100)}%`;
          } else {
            lockBadge.className = 'badge badge-amber';
            lockBadge.textContent = 'Calibrating';
          }
        }
        if (tutorialCallout) {
          if (this.sim.cancellationPercent >= 85) {
            tutorialCallout.style.borderColor = 'rgba(46, 255, 150, 0.55)';
            tutorialCallout.textContent =
              'Destructive interference achieved! Keep the chamber steady as the Fern Spore centers and locks.';
          }
        }
        this.controlDeck?.updateDynamicReadouts();
      }

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  togglePause() {
    if (!this.sim || this.sim.status === 'won' || this.sim.status === 'lost') return;
    if (this.sim.status === 'paused') {
      this.sim.status = 'running';
      this.sceneManager.closeOverlay();
    } else {
      this.sim.status = 'paused';
      this.sceneManager.openOverlay(OVERLAYS.PAUSE, {
        onResume: () => {
          if (this.sim && this.sim.status === 'paused') {
            this.sim.status = 'running';
          }
        },
        onRestart: () => this.restartChamber()
      });
    }
  }

  restartChamber() {
    this.sceneManager.navigate(SCREENS.GAMEPLAY, {
      levelId: this.levelId,
      guided: this.guided
    });
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.onResize) {
      window.removeEventListener('resize', this.onResize);
      this.onResize = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
    this.inputController?.destroy();
    this.controlDeck?.destroy();
    this.sim = null;
    this.renderer = null;
  }
}
