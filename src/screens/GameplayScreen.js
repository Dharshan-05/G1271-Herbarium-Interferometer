import { GAME_META, OVERLAYS, SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { ScoringEngine } from '../physics/ScoringEngine.js';
import { SimulationEngine } from '../physics/SimulationEngine.js';
import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';
import { SpatialWaveRenderer } from '../render/SpatialWaveRenderer.js';
import { EmitterControlDeck } from '../ui/EmitterControlDeck.js';
import { iconPause, iconReset, iconSound, iconStar, renderEmblem } from '../ui/Icons.js';
import { InputController } from '../ui/InputController.js';

/**
 * Spatial 2D Gameplay Screen matching Reference 3:
 * - Top HUD: Emblem, Level X/20, Projected Stars, Timer, Moves, Pause, Sound, Settings
 * - Left Panel: Objective, Live Mini Specimen Terrarium, Disturbance/Threshold, Hints, Reset & Undo
 * - Center: Dominant 2D Spatial Wave Arena + Legend & Lock Status Bar
 * - Right Panel: Emitter Selection, Phase/Amplitude/Freq/Pos Controls, Submit CTA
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

    const primarySpec = this.sim.specimens[0] || { name: 'Fern Spore', species: 'fern', calmThreshold: 0.24 };
    const { muted } = this.store.get().settings;
    const movesDisplay = levelConfig.moveLimit ? `0 / ${levelConfig.moveLimit}` : '0';

    root.innerHTML = `
      <div class="gameplay-shell">
        <header class="panel-glass gameplay-hud-top" aria-label="Chamber Telemetry">
          <div style="display:flex;align-items:center;gap:0.65rem;">
            ${renderEmblem(32)}
            <div>
              <div style="display:flex;align-items:center;gap:0.5rem;">
                <span class="badge badge-cyan font-mono">LEVEL ${levelConfig.id} / ${GAME_META.totalLevels}</span>
                <strong style="font-size:0.94rem;">${levelConfig.name}</strong>
              </div>
              <div class="muted-copy" style="font-size:0.74rem;">${levelConfig.difficulty} · ${primarySpec.name}</div>
            </div>
          </div>

          <div class="hud-metrics">
            <div class="hud-metric-item">
              <span class="telemetry-label">Stars</span>
              <span id="hud-stars" class="star-row">${[1, 2, 3].map((n) => iconStar(n <= 3, 14)).join('')}</span>
            </div>
            <div class="hud-metric-item">
              <span class="telemetry-label">Score</span>
              <span id="hud-score" class="telemetry-value">0</span>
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
            <button id="btn-hud-sound" class="btn btn-icon" type="button" aria-label="Toggle mute" title="Mute / Unmute">${iconSound(muted)}</button>
            <button id="btn-hud-settings" class="btn btn-sm" type="button" title="Settings">Settings</button>
            <button id="btn-hud-pause" class="btn btn-icon" type="button" aria-label="Pause simulation" title="Pause (Esc)">${iconPause()}</button>
          </div>
        </header>

        <div class="gameplay-arena-grid">
          <!-- LEFT OBJECTIVE PANEL -->
          <aside class="panel-glass objective-sidebar" aria-label="Chamber Objective">
            <div class="control-header">
              <h2 class="section-heading">OBJECTIVE</h2>
              <span class="badge badge-neon">${primarySpec.name}</span>
            </div>

            <p style="font-size:0.84rem;line-height:1.45;">${levelConfig.summary}</p>

            <canvas id="mini-terrarium-canvas" class="mini-terrarium-canvas" width="230" height="145"></canvas>

            <div class="control-card">
              <div class="control-header">
                <span class="telemetry-label">Status</span>
                <span id="hud-disturb-badge" class="badge badge-coral">Unstable</span>
              </div>
              <div class="control-header">
                <span class="telemetry-label">Target RMS</span>
                <span id="hud-target-rms" class="font-mono" style="color:var(--text-primary);">0.00 / ${primarySpec.calmThreshold.toFixed(2)}</span>
              </div>
              <div class="control-header">
                <span class="telemetry-label">Stability</span>
                <span id="hud-stability" class="font-mono" style="color:var(--accent-neon);">0%</span>
              </div>
              <div class="control-header">
                <span class="telemetry-label">Cancellation</span>
                <span id="hud-cancel" class="font-mono" style="color:var(--accent-cyan);">0%</span>
              </div>
            </div>

            ${
              this.guided && levelConfig.tutorialHint
                ? `<div id="tutorial-callout" class="tutorial-callout">${levelConfig.tutorialHint}</div>`
                : `<div class="muted-copy" style="font-size:0.76rem;">Keys: ←/→ Phase · ↑/↓ Amp · Space +180° · 1–4 Emitter</div>`
            }

            <div style="margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
              <button id="btn-hud-reset" class="btn btn-sm" type="button">${iconReset(14)} Reset</button>
              <button id="btn-hud-undo" class="btn btn-sm" type="button" disabled>Undo</button>
            </div>
          </aside>

          <!-- CENTER SPATIAL 2D WAVE ARENA -->
          <section class="arena-center-col" aria-label="Spatial 2D Wave Arena">
            <div class="chamber-frame chamber-canvas-wrap">
              <canvas id="chamber-canvas" class="chamber-canvas"></canvas>
            </div>

            <div class="panel-metallic arena-bottom-bar">
              <div style="display:flex;align-items:center;gap:0.9rem;flex-wrap:wrap;font-size:0.76rem;color:var(--text-secondary);">
                <span><span style="color:#FF4D6D;">●</span> Disturbance</span>
                <span><span style="color:#38BDF8;">●</span> Emitter A</span>
                <span><span style="color:#A855F7;">●</span> Emitter B</span>
                <span><span style="color:#2EFF96;">■</span> Target Zone</span>
              </div>
              <span id="hud-lock-status" class="badge badge-amber" aria-live="polite">Calibrating</span>
            </div>
          </section>

          <!-- RIGHT CONTROLS PANEL -->
          <aside id="control-deck" class="panel-glass control-deck" aria-label="Emitter Controls">
            <div class="control-header">
              <h2 class="section-heading">CONTROLS</h2>
              <span id="deck-emitter-count" class="badge badge-cyan">${this.sim.getPlayerEmitters().length} Emitters</span>
            </div>
            <div id="emitter-tabs" class="emitter-tabs"></div>
            <div id="emitter-controls-body" style="display:flex;flex-direction:column;gap:0.65rem;"></div>

            <button id="btn-hud-submit" class="btn btn-primary" type="button" style="margin-top:auto;width:100%;">
              ▶ SUBMIT
            </button>
          </aside>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#chamber-canvas');
    this.renderer = new SpatialWaveRenderer(canvas, this.store, this.particles);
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
    this.subscribeSimulationEvents();
    this.startLoop(root, primarySpec.species);
  }

  bindHudEvents(root) {
    root.querySelector('#btn-hud-sound')?.addEventListener('click', (e) => {
      const nextMuted = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: nextMuted });
      e.currentTarget.innerHTML = iconSound(nextMuted);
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
        this.controlDeck?.render();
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
    const wrap = root.querySelector('.chamber-canvas-wrap');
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
          result: { ...result, species: primarySpec?.species || 'fern', specimenName: primarySpec?.name || 'Fern Spore' },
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

  startLoop(root, speciesKey) {
    const scoreEl = root.querySelector('#hud-score');
    const starsEl = root.querySelector('#hud-stars');
    const cancelEl = root.querySelector('#hud-cancel');
    const targetRmsEl = root.querySelector('#hud-target-rms');
    const stabilityEl = root.querySelector('#hud-stability');
    const disturbBadge = root.querySelector('#hud-disturb-badge');
    const timerEl = root.querySelector('#hud-timer');
    const movesEl = root.querySelector('#hud-moves');
    const undoBtn = root.querySelector('#btn-hud-undo');
    const submitBtn = root.querySelector('#btn-hud-submit');
    const lockBadge = root.querySelector('#hud-lock-status');
    const tutorialCallout = root.querySelector('#tutorial-callout');
    const miniTerrarium = root.querySelector('#mini-terrarium-canvas');
    const miniCtx = miniTerrarium ? miniTerrarium.getContext('2d') : null;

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

      if (this.sim && miniCtx && miniTerrarium) {
        const allCalm = this.sim.specimens.every((s) => s.isCalm);
        const reduced = this.store.get().settings.reducedMotion;
        drawContainmentVessel(miniCtx, miniTerrarium.width, miniTerrarium.height, {
          species: speciesKey,
          state: allCalm ? 'stabilized' : 'vibrant',
          time: reduced ? 0 : this.sim.simTime
        });
      }

      if (this.sim) {
        if (scoreEl) scoreEl.textContent = this.sim.liveScore.toLocaleString();
        if (cancelEl) cancelEl.textContent = `${Math.round(this.sim.cancellationPercent)}%`;
        const primarySp = this.sim.specimens[0];
        if (primarySp) {
          if (targetRmsEl) {
            targetRmsEl.textContent = `${primarySp.regionRms.toFixed(2)} / ${primarySp.calmThreshold.toFixed(2)}`;
          }
          if (stabilityEl) {
            stabilityEl.textContent = `${Math.round(primarySp.stabilityPercent)}%`;
          }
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
          starsEl.innerHTML = [1, 2, 3].map((n) => iconStar(n <= proj, 14)).join('');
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
          tutorialCallout.style.borderColor = 'rgba(46, 255, 150, 0.55)';
          tutorialCallout.textContent =
            'Destructive interference achieved around the specimen! Hold steady or click SUBMIT to lock containment.';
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
