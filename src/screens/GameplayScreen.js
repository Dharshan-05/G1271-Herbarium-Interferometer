import { OVERLAYS, SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { ScoringEngine } from '../physics/ScoringEngine.js';
import { SimulationEngine } from '../physics/SimulationEngine.js';
import { SpatialWaveRenderer } from '../render/SpatialWaveRenderer.js';
import { EmitterControlDeck } from '../ui/EmitterControlDeck.js';
import { iconPause, iconReset, iconSound, iconStar, renderEmblem } from '../ui/Icons.js';
import { InputController } from '../ui/InputController.js';

/**
 * Full-Bleed Holographic 2D Spatial Gameplay Screen (v2).
 * - Full-screen 2D wave simulation canvas (100vw × 100dvh)
 * - Floating top HUD capsules (Chamber, Stars/Score/Time/Moves, Audio/Settings/Pause)
 * - Floating collapsible Mission & Telemetry pod (Objective, RMS, Stability, Lock Status)
 * - Floating rotary Emitter Control Pods (Emitter A / B / ...)
 * - Floating bottom-center Action Dock (Reset, Undo, Legend, Submit)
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

    const primarySpec = this.sim.specimens[0] || {
      name: 'Fern Spore',
      species: 'fern',
      calmThreshold: 0.24
    };
    const { muted } = this.store.get().settings;
    const movesDisplay = levelConfig.moveLimit ? `0 / ${levelConfig.moveLimit}` : '0';
    const chamberNum = String(levelConfig.id).padStart(2, '0');

    root.innerHTML = `
      <div class="gameplay-stage">
        <div class="arena-canvas-layer">
          <canvas id="chamber-canvas" class="chamber-canvas" aria-label="Spatial 2D wave interference arena"></canvas>
        </div>
        <div class="arena-vignette"></div>
        <div class="arena-reticle arena-reticle--tl"></div>
        <div class="arena-reticle arena-reticle--tr"></div>
        <div class="arena-reticle arena-reticle--bl"></div>
        <div class="arena-reticle arena-reticle--br"></div>

        <!-- FLOATING TOP HUD CAPSULES -->
        <header class="hud-float-top">
          <div class="hud-pill">
            ${renderEmblem(30)}
            <div style="display:flex;flex-direction:column;line-height:1.15;">
              <span class="label-meta" style="font-size:0.66rem;color:var(--accent-cyan);">CHAMBER ${chamberNum} / 20</span>
              <strong style="font-size:0.9rem;color:var(--text-primary);">${levelConfig.name}</strong>
            </div>
          </div>

          <div class="hud-pill">
            <div class="hud-metrics">
              <div class="hud-metric-item">
                <span class="label-meta" style="font-size:0.62rem;">Stars</span>
                <div class="star-row" id="hud-stars">
                  ${iconStar(true, 13)}${iconStar(true, 13)}${iconStar(true, 13)}
                </div>
              </div>
              <div class="hud-metric-item">
                <span class="label-meta" style="font-size:0.62rem;">Score</span>
                <span class="mono" id="hud-score" style="font-weight:700;font-size:0.86rem;color:var(--accent-neon);">0</span>
              </div>
              <div class="hud-metric-item">
                <span class="label-meta" style="font-size:0.62rem;">Time</span>
                <span class="mono" id="hud-timer" style="font-weight:700;font-size:0.86rem;">0.0s</span>
              </div>
              <div class="hud-metric-item">
                <span class="label-meta" style="font-size:0.62rem;">Moves</span>
                <span class="mono" id="hud-moves" style="font-weight:700;font-size:0.86rem;">${movesDisplay}</span>
              </div>
            </div>
          </div>

          <div class="hud-pill">
            <div class="hud-actions">
              <button class="btn btn-icon" id="btn-hud-sound" type="button" title="Toggle Sound" aria-label="Toggle Sound">
                ${iconSound(muted, 16)}
              </button>
              <button class="btn btn-icon" id="btn-hud-settings" type="button" title="Settings" aria-label="Settings">
                ⚙
              </button>
              <button class="btn btn-icon" id="btn-hud-pause" type="button" title="Pause (Esc)" aria-label="Pause">
                ${iconPause(16)}
              </button>
            </div>
          </div>
        </header>

        <!-- FLOATING COLLAPSIBLE MISSION & TELEMETRY POD -->
        <aside class="mission-pod" id="mission-pod">
          <div class="mission-pod-head">
            <div style="display:flex;align-items:center;gap:0.45rem;min-width:0;">
              <span class="badge badge-cyan" style="font-size:0.62rem;">TELEMETRY</span>
              <strong style="font-size:0.82rem;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${primarySpec.name}</strong>
            </div>
            <button class="btn btn-sm" id="btn-toggle-mission" type="button" aria-label="Collapse Telemetry" title="Collapse / Expand">▾</button>
          </div>

          <div class="mission-pod-body">
            <p class="mission-summary-text" style="font-size:0.76rem;color:var(--text-secondary);line-height:1.38;margin:0;">
              ${levelConfig.summary || 'Stabilize the botanical specimen inside the target zone.'}
            </p>

            <div class="mission-telemetry-grid">
              <div class="telemetry-chip">
                <span class="label-meta" style="font-size:0.62rem;">Target RMS</span>
                <span class="mono" id="hud-target-rms" style="font-size:0.78rem;color:var(--accent-cyan);font-weight:700;">-- / ${primarySpec.calmThreshold.toFixed(2)}</span>
              </div>
              <div class="telemetry-chip">
                <span class="label-meta" style="font-size:0.62rem;">Cancel</span>
                <span class="mono" id="hud-cancel" style="font-size:0.78rem;color:var(--accent-neon);font-weight:700;">0%</span>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:0.25rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="label-meta" style="font-size:0.64rem;">Stability</span>
                <span class="mono" id="hud-stability" style="font-size:0.75rem;color:var(--accent-neon);font-weight:700;">0%</span>
              </div>
              <div class="telemetry-bar-track">
                <div class="telemetry-bar-fill" id="hud-stability-bar"></div>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
              <span class="badge badge-coral" id="hud-disturb-badge" style="font-size:0.64rem;">Unstable</span>
              <span class="badge badge-amber" id="hud-lock-status" style="font-size:0.64rem;">Calibrating Field</span>
            </div>

            ${
              this.guided
                ? `<div class="tutorial-callout" id="tutorial-callout" style="font-size:0.74rem;padding:0.48rem 0.62rem;">
                    ${levelConfig.tutorialHint || 'Rotate the Phase Dial and tune Amplitude until wave interference stabilizes the specimen.'}
                   </div>`
                : ''
            }
          </div>
        </aside>

        <!-- FLOATING ROTARY EMITTER CONTROL PODS -->
        <div class="emitter-pods-dock" id="emitter-pods-dock"></div>

        <!-- FLOATING BOTTOM-CENTER ACTION DOCK -->
        <div class="action-dock-float">
          <button class="btn btn-sm" id="btn-hud-reset" type="button" title="Reset Chamber (R)">
            ${iconReset(14)} Reset
          </button>
          <button class="btn btn-sm" id="btn-hud-undo" type="button" disabled title="Undo">
            ↶ Undo
          </button>
          <div class="wave-legend-inline" aria-hidden="true">
            <span class="legend-dot"><i style="color:#ff365d;background:#ff365d;"></i>Disturbance</span>
            <span class="legend-dot"><i style="color:#00e5ff;background:#00e5ff;"></i>Emitter</span>
            <span class="legend-dot"><i style="color:#00ff85;background:#00ff85;"></i>Calm</span>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-hud-submit" type="button" style="padding:0.46rem 1.05rem;border-radius:999px;font-weight:700;">
            ▶ SUBMIT
          </button>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#chamber-canvas');
    this.renderer = new SpatialWaveRenderer(canvas, this.store, this.particles);
    this.renderer.resize();

    const podsDock = root.querySelector('#emitter-pods-dock');
    this.controlDeck = new EmitterControlDeck(podsDock, {
      onSelectEmitter: (idx) => {
        if (this.selectedEmitterIdx === idx) return;
        this.selectedEmitterIdx = idx;
        this.store.patch({ selectedEmitterIndex: idx });
        this.controlDeck.render(this.sim, this.selectedEmitterIdx);
      },
      onAdjust: (idx, param, val, extra) => {
        if (!this.sim) return;
        this.selectedEmitterIdx = idx;
        this.sim.adjustEmitter(idx, param, val, extra);
        this.controlDeck.syncValues(this.sim, this.selectedEmitterIdx);
      },
      onCommit: () => {
        this.sim?.commitGesture();
      }
    });
    this.controlDeck.render(this.sim, this.selectedEmitterIdx);

    this.inputController = new InputController({
      canvas,
      renderer: this.renderer,
      getSim: () => this.sim,
      getSelectedIndex: () => this.selectedEmitterIdx,
      onSelectEmitter: (idx) => {
        this.selectedEmitterIdx = idx;
        this.controlDeck.render(this.sim, this.selectedEmitterIdx);
      },
      onSyncControls: () => {
        this.controlDeck.syncValues(this.sim, this.selectedEmitterIdx);
      },
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.restartChamber()
    });

    this.bindHudEvents(root);
    this.subscribeSimulationEvents();
    this.startLoop(root);
  }

  bindHudEvents(root) {
    const missionPod = root.querySelector('#mission-pod');
    const toggleBtn = root.querySelector('#btn-toggle-mission');
    toggleBtn?.addEventListener('click', () => {
      const collapsed = missionPod.classList.toggle('is-collapsed');
      toggleBtn.textContent = collapsed ? '▸' : '▾';
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-hud-sound')?.addEventListener('click', (e) => {
      const nextMuted = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: nextMuted });
      e.currentTarget.innerHTML = iconSound(nextMuted, 16);
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-hud-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.SETTINGS, { returnToGameplay: true });
    });

    root.querySelector('#btn-hud-reset')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.restartChamber();
    });

    root.querySelector('#btn-hud-undo')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      if (this.sim?.undo()) {
        this.controlDeck?.syncValues(this.sim, this.selectedEmitterIdx);
      }
    });

    root.querySelector('#btn-hud-submit')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      const res = this.sim?.submitSolution();
      if (res && !res.ok) {
        this.eventBus.emit('toast:show', {
          title: 'Target Not Yet Calm',
          message: res.reason,
          tone: 'amber'
        });
      }
    });

    root.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.togglePause();
    });

    this.onResize = () => this.renderer?.resize();
    window.addEventListener('resize', this.onResize);
    const wrap = root.querySelector('.arena-canvas-layer');
    if (wrap && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.renderer?.resize());
      this.resizeObserver.observe(wrap);
    }
  }

  subscribeSimulationEvents() {
    this.unsubs.push(
      this.eventBus.on('sim:won', (result) => {
        const primarySpec = this.sim?.specimens[0];
        this.sceneManager.openOverlay(OVERLAYS.LEVEL_COMPLETE, {
          result: {
            ...result,
            species: primarySpec?.species || 'fern',
            specimenName: primarySpec?.name || 'Fern Spore'
          },
          onReplay: () => this.restartChamber()
        });
      })
    );

    this.unsubs.push(
      this.eventBus.on('sim:lost', ({ reason, disturbancePercent, levelId }) => {
        const primarySpec = this.sim?.specimens[0];
        this.sceneManager.openOverlay(OVERLAYS.GAME_OVER, {
          levelId,
          reason,
          disturbancePercent,
          regionRms: primarySpec?.regionRms ?? null,
          species: primarySpec?.species || 'fern',
          onRetry: () => this.restartChamber()
        });
      })
    );
  }

  startLoop(root) {
    const scoreEl = root.querySelector('#hud-score');
    const starsEl = root.querySelector('#hud-stars');
    const cancelEl = root.querySelector('#hud-cancel');
    const targetRmsEl = root.querySelector('#hud-target-rms');
    const stabilityEl = root.querySelector('#hud-stability');
    const stabilityBar = root.querySelector('#hud-stability-bar');
    const disturbBadge = root.querySelector('#hud-disturb-badge');
    const timerEl = root.querySelector('#hud-timer');
    const movesEl = root.querySelector('#hud-moves');
    const undoBtn = root.querySelector('#btn-hud-undo');
    const submitBtn = root.querySelector('#btn-hud-submit');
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
        const primarySp = this.sim.specimens[0];
        if (primarySp) {
          if (targetRmsEl) {
            targetRmsEl.textContent = `${primarySp.regionRms.toFixed(2)} / ${primarySp.calmThreshold.toFixed(2)}`;
          }
          const stabPct = Math.round(primarySp.stabilityPercent);
          if (stabilityEl) stabilityEl.textContent = `${stabPct}%`;
          if (stabilityBar) stabilityBar.style.width = `${Math.max(0, Math.min(100, stabPct))}%`;
        }

        if (starsEl) {
          const proj = ScoringEngine.evaluate({
            levelId: this.levelId,
            accuracy: this.sim.cancellationPercent,
            timeTaken: this.sim.elapsedTime,
            parTime: this.sim.parTime,
            moves: this.sim.moves,
            parMoves: this.sim.parMoves
          }).stars;
          starsEl.innerHTML = [1, 2, 3].map((n) => iconStar(n <= proj, 13)).join('');
        }

        if (disturbBadge) {
          const allCalmNow = this.sim.specimens.every((p) => p.isCalm);
          const dPct = Math.round(this.sim.disturbancePercent);
          if (allCalmNow) {
            disturbBadge.className = 'badge badge-neon';
            disturbBadge.textContent = `Stable (${dPct}%)`;
          } else if (dPct <= 45) {
            disturbBadge.className = 'badge badge-amber';
            disturbBadge.textContent = `Calibrating (${dPct}%)`;
          } else {
            disturbBadge.className = 'badge badge-coral';
            disturbBadge.textContent = `Unstable (${dPct}%)`;
          }
        }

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

        if (undoBtn) {
          undoBtn.disabled = !this.sim.canUndo();
        }

        const allCalmAndInZone = this.sim.specimens.every((p) => p.inTargetZone && p.isCalm);
        if (submitBtn) {
          submitBtn.textContent = allCalmAndInZone ? '▶ SUBMIT LOCK' : '▶ SUBMIT';
        }

        if (lockBadge) {
          if (this.sim.status === 'won') {
            lockBadge.className = 'badge badge-neon';
            lockBadge.textContent = 'Equilibrium Locked';
          } else if (allCalmAndInZone) {
            const avgRatio =
              this.sim.specimens.reduce((s, p) => s + p.getLockRatio(), 0) /
              this.sim.specimens.length;
            lockBadge.className = 'badge badge-cyan';
            lockBadge.textContent = `Stabilizing ${Math.round(avgRatio * 100)}%`;
          } else {
            lockBadge.className = 'badge badge-amber';
            lockBadge.textContent = 'Calibrating Field';
          }
        }

        if (tutorialCallout && this.sim.cancellationPercent >= 85) {
          tutorialCallout.style.borderColor = 'rgba(0, 255, 133, 0.55)';
          tutorialCallout.textContent =
            'Destructive interference achieved! Hold steady or click SUBMIT to lock containment.';
        }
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
    this.sim = null;
    this.renderer = null;
  }
}
