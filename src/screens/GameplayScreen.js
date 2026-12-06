import { OVERLAYS, PHYSICS_DEFAULTS, SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { ScoringEngine } from '../physics/ScoringEngine.js';
import { SimulationEngine } from '../physics/SimulationEngine.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';
import { SpatialWaveRenderer } from '../render/SpatialWaveRenderer.js';
import { SpecimenChamber } from '../components/SpecimenChamber.js';
import { EmitterControlDeck } from '../ui/EmitterControlDeck.js';
import {
  iconClock,
  iconLeaf,
  iconMoves,
  iconPause,
  iconPlay,
  iconReset,
  iconSettings,
  iconSound,
  iconStar,
  iconTarget,
  iconUndo,
  renderEmblem
} from '../ui/Icons.js';
import { InputController } from '../ui/InputController.js';

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * 5-Zone Futuristic Botanical Laboratory Gameplay Screen.
 * TOP: Floating HUD (brand, level/stars/score/time/moves, pause/sound/settings)
 * LEFT: Objective + Specimen Chamber + Telemetry + Controls
 * CENTER: Metallic-framed 2D spatial wave simulation arena
 * RIGHT: Independent Emitter A/B/... rotary & slider cards + Target Zone radar
 * BOTTOM: Reset, Undo, Wave Legend, Submit
 */
export class GameplayScreen {
  constructor({ sceneManager, store, eventBus, particles = null }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.particles = particles;

    this.levelId = 1;
    this.sim = null;
    this.renderer = null;
    this.specimenChamber = null;
    this.controlDeck = null;
    this.inputController = null;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.selectedEmitterIdx = 0;
    this.unsubs = [];
    this.resizeObserver = null;
    this.onWindowResize = null;
    this.dom = {};
  }

  mount(root, params = {}) {
    this.levelId = params.levelId || this.store.get().currentLevelId || 1;
    this.selectedEmitterIdx = 0;
    this.store.patch({ currentLevelId: this.levelId, selectedEmitterIndex: 0 });

    const levelConfig = getLevelConfig(this.levelId);
    this.sim = new SimulationEngine(levelConfig, this.eventBus);
    this.eventBus.emit('sim:started', { levelId: this.levelId });

    const primarySpec = this.sim.specimens[0] || {
      name: 'Fern Spore',
      species: 'fern',
      calmThreshold: 0.26
    };
    const { muted } = this.store.get().settings;
    const movesDisplay = levelConfig.moveLimit ? `0 / ${levelConfig.moveLimit}` : '0';

    root.innerHTML = `
      <div class="gp-shell">
        <!-- TOP FLOATING HUD -->
        <header class="gp-top">
          <div class="gp-brand">
            ${renderEmblem(36)}
            <div class="gp-brand-text">
              <span class="gp-brand-title">G1271</span>
              <span class="gp-brand-sub">Herbarium Interferometer</span>
            </div>
          </div>

          <div class="hud-capsule hud-capsule--bar gp-hud-center">
            <div class="gp-level-meta">
              <span class="label-meta" style="color:var(--accent-cyan);font-size:0.68rem;">LEVEL ${levelConfig.id} / 20</span>
              <span style="font-size:0.78rem;color:var(--text-secondary);white-space:nowrap;max-width:190px;overflow:hidden;text-overflow:ellipsis;">${levelConfig.name}</span>
            </div>

            <div style="display:flex;align-items:center;gap:4px;" id="hud-stars" aria-label="Projected Stars">
              ${iconStar(true, 18)}${iconStar(true, 18)}${iconStar(true, 18)}
            </div>

            <div class="gp-hud-stat">
              ${iconStar(true, 17)}
              <div>
                <span class="gp-hud-stat-label">Score</span>
                <span class="gp-hud-stat-val" id="hud-score">0</span>
              </div>
            </div>

            <div class="gp-hud-stat">
              ${iconClock(17)}
              <div>
                <span class="gp-hud-stat-label">Time</span>
                <span class="gp-hud-stat-val" id="hud-timer">${formatClock(levelConfig.timeLimit ?? 0)}</span>
              </div>
            </div>

            <div class="gp-hud-stat">
              ${iconMoves(17)}
              <div>
                <span class="gp-hud-stat-label">Moves</span>
                <span class="gp-hud-stat-val" id="hud-moves">${movesDisplay}</span>
              </div>
            </div>
          </div>

          <div class="gp-top-actions">
            <button type="button" class="btn-icon-circle" id="btn-hud-pause" title="Pause (Esc)" aria-label="Pause">
              ${iconPause(16)}
            </button>
            <button type="button" class="btn-icon-circle ${muted ? 'is-muted' : ''}" id="btn-hud-sound" title="Toggle Sound" aria-label="Toggle Sound">
              ${iconSound(muted, 16)}
            </button>
            <button type="button" class="btn-icon-circle" id="btn-hud-settings" title="Settings" aria-label="Settings">
              ${iconSettings(16)}
            </button>
          </div>
        </header>

        <!-- LEFT COLUMN: OBJECTIVE & CONTROLS -->
        <aside class="gp-left">
          <section class="holo-panel gp-objective-panel">
            <div class="holo-panel-header">
              <div class="holo-panel-title">
                ${iconLeaf(15)}
                <span>OBJECTIVE</span>
              </div>
              <span class="label-meta" style="font-size:0.6rem;color:var(--accent-emerald);">${primarySpec.name}</span>
            </div>
            <div class="gp-objective-body">
              <p class="gp-objective-text">${levelConfig.summary}</p>
              <div class="specimen-chamber-box">
                <canvas id="specimen-preview-canvas" style="width:100%;height:100%;" aria-label="Specimen Chamber Preview"></canvas>
              </div>
              <div class="telemetry-list">
                <div class="telemetry-row">
                  <span class="text-secondary">Disturbance</span>
                  <span class="telemetry-badge telemetry-badge--red" id="tel-disturbance">High (100%)</span>
                </div>
                <div class="telemetry-row">
                  <span class="text-secondary">Cancellation</span>
                  <span class="telemetry-badge telemetry-badge--cyan" id="tel-cancellation">0%</span>
                </div>
                <div class="telemetry-row">
                  <span class="text-secondary">Stability Target</span>
                  <span class="telemetry-badge telemetry-badge--emerald" id="tel-target">RMS ≤ ${primarySpec.calmThreshold.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="holo-panel gp-controls-panel">
            <div class="holo-panel-header">
              <div class="holo-panel-title">
                <span>CONTROLS</span>
              </div>
            </div>
            <div class="gp-controls-body">
              <div class="control-hint-row">
                <span class="keycap-group">
                  <span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span>
                </span>
                <span>Move View</span>
              </div>
              <div class="control-hint-row">
                <span class="keycap-group">
                  <span class="keycap">←</span><span class="keycap">→</span>
                </span>
                <span>Adjust Phase</span>
              </div>
              <div class="control-hint-row">
                <span class="keycap-group">
                  <span class="keycap">Click</span>
                </span>
                <span>Select Emitter</span>
              </div>
              <div class="control-hint-row">
                <span class="keycap-group">
                  <span class="keycap">R</span><span class="keycap">Z</span>
                </span>
                <span>Reset / Undo</span>
              </div>
            </div>
          </section>
        </aside>

        <!-- CENTER SPATIAL SIMULATION ARENA -->
        <main class="gp-center">
          <div class="arena-metal-frame">
            <span class="arena-corner-bracket arena-corner-bracket--tl"></span>
            <span class="arena-corner-bracket arena-corner-bracket--tr"></span>
            <span class="arena-corner-bracket arena-corner-bracket--bl"></span>
            <span class="arena-corner-bracket arena-corner-bracket--br"></span>
            <div class="arena-inner-bezel">
              <canvas id="chamber-canvas" class="chamber-canvas" aria-label="2D Spatial Wave Interference Arena"></canvas>
              <button type="button" id="btn-recenter-view" class="arena-pan-badge" style="display:none;" title="Reset View Pan">
                <span>PAN ACTIVE</span>
                <span style="color:var(--text-primary);">✕</span>
              </button>
            </div>
          </div>
        </main>

        <!-- RIGHT COLUMN: EMITTERS & TARGET ZONE -->
        <aside class="gp-right">
          <div id="emitter-deck" class="emitter-deck-scroll"></div>

          <section class="holo-panel holo-panel--emerald target-zone-panel">
            <div class="holo-panel-header">
              <div class="holo-panel-title">
                ${iconTarget(15)}
                <span>TARGET ZONE</span>
              </div>
              <span class="label-meta" id="target-lock-state" style="font-size:0.6rem;color:var(--accent-amber);">TUNING</span>
            </div>
            <div class="target-zone-body">
              <div class="target-radar-wrap">
                <svg width="62" height="62" viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r="28" fill="rgba(4,24,18,0.8)" stroke="#2eff96" stroke-opacity="0.45" stroke-width="1.5"/>
                  <circle cx="32" cy="32" r="19" fill="none" stroke="#2eff96" stroke-opacity="0.35" stroke-width="1"/>
                  <circle cx="32" cy="32" r="10" fill="none" stroke="#2eff96" stroke-opacity="0.5" stroke-width="1"/>
                  <line x1="32" y1="4" x2="32" y2="60" stroke="#2eff96" stroke-opacity="0.3" stroke-width="1"/>
                  <line x1="4" y1="32" x2="60" y2="32" stroke="#2eff96" stroke-opacity="0.3" stroke-width="1"/>
                  <circle id="target-radar-core" cx="32" cy="32" r="5" fill="#2eff96"/>
                </svg>
              </div>
              <div class="target-zone-metrics">
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
                  <span class="text-secondary" style="font-size:0.74rem;">Stability</span>
                  <span class="mono text-emerald" id="target-stability-pct" style="font-size:1.18rem;font-weight:700;">0%</span>
                </div>
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
                  <span class="text-muted" style="font-size:0.7rem;">Cancellation</span>
                  <span class="mono text-cyan" id="target-cancel-pct" style="font-size:0.78rem;font-weight:700;">0%</span>
                </div>
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
                  <span class="text-muted" style="font-size:0.7rem;">Current RMS</span>
                  <span class="mono" id="target-rms-readout" style="font-size:0.78rem;font-weight:700;">0.00 / ${primarySpec.calmThreshold.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </section>
        </aside>

        <!-- BOTTOM ACTION DOCK -->
        <footer class="gp-bottom">
          <div class="gp-bottom-left">
            <button type="button" class="btn btn-metal" id="btn-reset" title="Reset Chamber (R)">
              ${iconReset(15)}
              <span>RESET</span>
            </button>
            <button type="button" class="btn btn-metal" id="btn-undo" title="Undo Last Step (Z)" disabled>
              ${iconUndo(15)}
              <span>UNDO</span>
            </button>
          </div>

          <div class="wave-legend-pill" aria-label="Wave Legend">
            <span class="legend-item"><span class="legend-dot legend-dot--cyan"></span>Emitter A</span>
            <span class="legend-item"><span class="legend-dot legend-dot--violet"></span>Emitter B</span>
            <span class="legend-item"><span class="legend-dot legend-dot--red"></span>Disturbance</span>
            <span class="legend-item"><span class="legend-dot legend-dot--emerald"></span>Target</span>
          </div>

          <button type="button" class="btn btn-emerald btn-submit-cta" id="btn-submit" title="Submit Calibration (Enter)">
            ${iconPlay(15)}
            <span>SUBMIT</span>
          </button>
        </footer>
      </div>
    `;

    this._cacheDom(root);
    this._initEngines(root);
    this._wireActions(root);
    this._startLoop();
  }

  _cacheDom(root) {
    this.dom = {
      stars: root.querySelector('#hud-stars'),
      score: root.querySelector('#hud-score'),
      timer: root.querySelector('#hud-timer'),
      moves: root.querySelector('#hud-moves'),
      soundBtn: root.querySelector('#btn-hud-sound'),
      disturbance: root.querySelector('#tel-disturbance'),
      cancellation: root.querySelector('#tel-cancellation'),
      targetStability: root.querySelector('#target-stability-pct'),
      targetCancel: root.querySelector('#target-cancel-pct'),
      targetRms: root.querySelector('#target-rms-readout'),
      targetLockState: root.querySelector('#target-lock-state'),
      targetRadarCore: root.querySelector('#target-radar-core'),
      undoBtn: root.querySelector('#btn-undo'),
      recenterBtn: root.querySelector('#btn-recenter-view'),
      arenaCanvas: root.querySelector('#chamber-canvas'),
      specimenCanvas: root.querySelector('#specimen-preview-canvas'),
      emitterDeck: root.querySelector('#emitter-deck')
    };
  }

  _initEngines() {
    this.renderer = new SpatialWaveRenderer(this.dom.arenaCanvas, this.store, this.particles);
    this.renderer.resize();

    this.specimenChamber = new SpecimenChamber(this.dom.specimenCanvas, this.sim.specimens[0]);

    this.controlDeck = new EmitterControlDeck(this.dom.emitterDeck, {
      getFineStep: () => this.store.get().settings.fineStepMode,
      onSelectEmitter: (idx) => this.selectEmitter(idx),
      onToggleEmitter: (idx) => {
        this.sim.adjustEmitter(idx, 'toggle', true);
        this.sim.commitGesture();
        this.syncControls();
      },
      onSetPhase: (idx, deg) => {
        this.sim.adjustEmitter(idx, 'phase', deg);
        this.syncControls();
      },
      onAdjustPhaseDelta: (idx, delta) => {
        const em = this.sim.getPlayerEmitters()[idx];
        if (!em) return;
        this.sim.adjustEmitter(idx, 'phase', normalizeDegrees(em.phaseDeg + delta));
        this.sim.commitGesture();
        this.syncControls();
      },
      onSetAmplitude: (idx, amp) => {
        this.sim.adjustEmitter(idx, 'amplitude', amp);
        this.syncControls();
      },
      onCommitGesture: () => {
        this.sim.commitGesture();
      }
    });
    this.controlDeck.build(this.sim.getPlayerEmitters(), this.selectedEmitterIdx);

    this.inputController = new InputController({
      canvas: this.dom.arenaCanvas,
      renderer: this.renderer,
      getSim: () => this.sim,
      getSelectedIndex: () => this.selectedEmitterIdx,
      getFineStep: () => this.store.get().settings.fineStepMode,
      onSelectEmitter: (idx) => this.selectEmitter(idx),
      onSyncControls: () => this.syncControls(),
      onRestart: () => this.restartChamber(),
      onUndo: () => this.undoStep(),
      onSubmit: () => this.submitCalibration(),
      onTogglePause: () => this.togglePause(),
      onPanView: (dx, dy) => {
        this.renderer.panBy(dx, dy);
        this._syncPanBadge();
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.renderer?.resize());
      this.resizeObserver.observe(this.dom.arenaCanvas.parentElement);
    }
    this.onWindowResize = () => this.renderer?.resize();
    window.addEventListener('resize', this.onWindowResize);

    this.unsubs.push(
      this.eventBus.on('sim:payloadLocked', ({ payload }) => {
        if (payload) {
          this.renderer?.triggerTargetPulse?.(payload.targetX, payload.targetY, '#2eff96');
          this.particles?.burst?.(payload.x, payload.y, 18, '#2eff96');
        }
      }),
      this.eventBus.on('sim:won', (result) => {
        const sp = this.sim?.specimens?.[0];
        if (sp) {
          this.renderer?.triggerTargetPulse?.(sp.targetX, sp.targetY, '#2eff96');
          this.particles?.burst?.(sp.x, sp.y, 26, '#2eff96');
        }
        this.sceneManager.openOverlay(OVERLAYS.LEVEL_COMPLETE, { result });
      }),
      this.eventBus.on('sim:lost', ({ reason }) => {
        this.sceneManager.openOverlay(OVERLAYS.GAME_OVER, {
          levelId: this.levelId,
          reason
        });
      }),
      this.eventBus.on('sim:emitterAdjusted', ({ emitter }) => {
        const col = emitter.waveColor === 'violet' ? '#a855f7' : emitter.waveColor === 'emerald' ? '#2eff96' : '#29f2ff';
        this.renderer?.triggerEmitterPulse(emitter.id, col);
      }),
      this.eventBus.on('settings:changed', () => {
        const { muted } = this.store.get().settings;
        if (this.dom.soundBtn) {
          this.dom.soundBtn.innerHTML = iconSound(muted, 16);
          this.dom.soundBtn.classList.toggle('is-muted', muted);
        }
      })
    );
  }

  _wireActions(root) {
    root.querySelector('#btn-hud-pause')?.addEventListener('click', () => this.togglePause());
    root.querySelector('#btn-hud-sound')?.addEventListener('click', () => {
      const curr = this.store.get().settings.muted;
      this.store.updateSettings({ muted: !curr });
      this.eventBus.emit('ui:click');
    });
    root.querySelector('#btn-hud-settings')?.addEventListener('click', () => {
      if (this.sim && this.sim.status === 'running') this.sim.status = 'paused';
      this.sceneManager.navigate(SCREENS.SETTINGS, {
        returnTo: SCREENS.GAMEPLAY,
        levelId: this.levelId
      });
    });

    root.querySelector('#btn-reset')?.addEventListener('click', () => this.restartChamber());
    root.querySelector('#btn-undo')?.addEventListener('click', () => this.undoStep());
    root.querySelector('#btn-submit')?.addEventListener('click', () => this.submitCalibration());
    this.dom.recenterBtn?.addEventListener('click', () => {
      this.renderer?.resetPan();
      this._syncPanBadge();
    });
  }

  _syncPanBadge() {
    if (!this.dom.recenterBtn || !this.renderer) return;
    const panned = Math.abs(this.renderer.panX) > 0.1 || Math.abs(this.renderer.panY) > 0.1;
    this.dom.recenterBtn.style.display = panned ? 'inline-flex' : 'none';
  }

  selectEmitter(idx) {
    const count = this.sim.getPlayerEmitters().length;
    if (idx < 0 || idx >= count) return;
    this.selectedEmitterIdx = idx;
    this.store.patch({ selectedEmitterIndex: idx });
    this.syncControls();
    this.eventBus.emit('ui:click');
  }

  syncControls() {
    this.controlDeck?.sync(this.sim.getPlayerEmitters(), this.selectedEmitterIdx);
    if (this.dom.undoBtn) {
      this.dom.undoBtn.disabled = !this.sim.canUndo();
    }
  }

  undoStep() {
    if (this.sim?.undo()) {
      this.syncControls();
      this.eventBus.emit('ui:click');
    }
  }

  restartChamber() {
    this.eventBus.emit('ui:click');
    this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: this.levelId });
  }

  submitCalibration() {
    if (!this.sim) return;
    const res = this.sim.submitSolution();
    if (!res.ok) {
      this.eventBus.emit('toast:show', {
        title: 'Calibration Incomplete',
        message: res.reason,
        tone: 'amber'
      });
    }
  }

  togglePause() {
    if (!this.sim) return;
    if (this.sim.status === 'running') {
      this.sim.status = 'paused';
      this.sceneManager.openOverlay(OVERLAYS.PAUSE, {
        levelId: this.levelId,
        onResume: () => {
          if (this.sim && this.sim.status === 'paused') this.sim.status = 'running';
        },
        onRestart: () => this.restartChamber()
      });
    } else if (this.sim.status === 'paused') {
      this.sceneManager.closeOverlay();
      this.sim.status = 'running';
    }
  }

  _startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(PHYSICS_DEFAULTS.maxDeltaTime, Math.max(0, (now - this.lastFrameTime) * 0.001));
      this.lastFrameTime = now;

      if (this.sim) {
        this.sim.update(dt);
        if (this.particles && this.store.get().settings.graphicsQuality !== 'low') {
          this.particles.update(dt, this.sim);
        }
        this.renderer?.render(this.sim, this.selectedEmitterIdx);
        this.specimenChamber?.setSpecimen(this.sim.specimens[0]);
        this.specimenChamber?.render(this.sim.simTime);
        this._updateHudTelemetry();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _updateHudTelemetry() {
    const sim = this.sim;
    if (!sim) return;
    const cfg = sim.levelConfig;
    const primary = sim.specimens[0];

    // Time
    if (this.dom.timer) {
      const tVal = sim.timeLimit ? Math.max(0, sim.timeLimit - sim.elapsedTime) : sim.elapsedTime;
      this.dom.timer.textContent = formatClock(tVal);
      if (sim.timeLimit && tVal <= 10) {
        this.dom.timer.style.color = 'var(--accent-red)';
      }
    }

    // Moves
    if (this.dom.moves) {
      this.dom.moves.textContent = sim.moveLimit ? `${sim.moves} / ${sim.moveLimit}` : String(sim.moves);
    }

    // Live Score & Projected Stars
    const evalScore = ScoringEngine.evaluate({
      levelId: cfg.id,
      accuracy: sim.cancellationPercent,
      timeTaken: sim.elapsedTime,
      parTime: sim.parTime,
      moves: sim.moves,
      parMoves: sim.parMoves
    });
    if (this.dom.score) {
      this.dom.score.textContent = String(evalScore.score);
    }
    if (this.dom.stars && evalScore.stars !== this._lastStars) {
      this._lastStars = evalScore.stars;
      this.dom.stars.innerHTML =
        iconStar(evalScore.stars >= 1, 18) +
        iconStar(evalScore.stars >= 2, 18) +
        iconStar(evalScore.stars >= 3, 18);
    }

    // Disturbance & Cancellation
    const distPct = Math.round(sim.disturbancePercent);
    const cancelPct = Math.round(sim.cancellationPercent);
    if (this.dom.disturbance) {
      const label = distPct >= 65 ? 'High' : distPct >= 30 ? 'Med' : 'Low';
      this.dom.disturbance.textContent = `${label} (${distPct}%)`;
      this.dom.disturbance.className = `telemetry-badge ${
        distPct >= 50 ? 'telemetry-badge--red' : 'telemetry-badge--cyan'
      }`;
    }
    if (this.dom.cancellation) {
      this.dom.cancellation.textContent = `${cancelPct}%`;
    }

    // Target Zone
    if (this.dom.targetStability) {
      this.dom.targetStability.textContent = `${cancelPct}%`;
    }
    if (this.dom.targetCancel) {
      this.dom.targetCancel.textContent = `${cancelPct}%`;
    }
    if (this.dom.targetRms && primary) {
      this.dom.targetRms.textContent = `${primary.regionRms.toFixed(2)} / ${primary.calmThreshold.toFixed(2)}`;
      this.dom.targetRms.style.color = primary.isCalm ? 'var(--accent-emerald)' : 'var(--accent-amber)';
    }
    if (this.dom.targetLockState && primary) {
      if (primary.isLocked) {
        this.dom.targetLockState.textContent = 'STABLE · LOCKED';
        this.dom.targetLockState.style.color = 'var(--accent-emerald)';
      } else if (primary.inTargetZone && primary.isCalm) {
        const pct = Math.min(100, Math.round((primary.holdProgress / primary.holdRequired) * 100));
        this.dom.targetLockState.textContent = `STABILIZING ${pct}%`;
        this.dom.targetLockState.style.color = 'var(--accent-cyan)';
      } else {
        const st = typeof primary.getHealthState === 'function' ? primary.getHealthState().toUpperCase() : 'TUNING';
        this.dom.targetLockState.textContent = st;
        this.dom.targetLockState.style.color =
          st === 'CRITICAL' ? 'var(--accent-red)' : st === 'RECOVERING' ? 'var(--accent-blue)' : 'var(--accent-amber)';
      }
    }
    if (this.dom.targetRadarCore && primary) {
      this.dom.targetRadarCore.setAttribute('fill', primary.isCalm ? '#2eff96' : '#fbbf24');
    }
    if (this.dom.undoBtn) {
      this.dom.undoBtn.disabled = !sim.canUndo();
    }
  }

  unmount() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.inputController?.destroy();
    this.resizeObserver?.disconnect();
    if (this.onWindowResize) window.removeEventListener('resize', this.onWindowResize);
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
  }
}
