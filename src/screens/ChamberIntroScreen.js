import { SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { drawContainmentVessel, SPECIMEN_SPECIES } from '../render/BotanicalSpecimenRenderer.js';

/**
 * Chamber Intro briefing screen matching the reference sheet:
 * showcases the target botanical specimen inside an illuminated glass vessel
 * alongside chamber objective, time limit, move limit, and Start action.
 */
export class ChamberIntroScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
  }

  mount(root, params = {}) {
    const levelId = params.levelId || this.store.get().currentLevelId || 1;
    this.store.patch({ currentLevelId: levelId });
    const cfg = getLevelConfig(levelId);
    const primarySpec = (cfg.specimens || cfg.payloads || [])[0] || {};
    const speciesKey = primarySpec.species || 'orchid';
    const speciesInfo = SPECIMEN_SPECIES[speciesKey] || SPECIMEN_SPECIES.orchid;
    const playerEmitters = (cfg.emitters || []).filter((e) => !e.isDisturbance);
    const disturbanceCount = (cfg.emitters || []).length - playerEmitters.length;
    const controlCaps = [
      playerEmitters.some((e) => !e.lockPhase) ? 'Phase' : null,
      playerEmitters.some((e) => !e.lockAmplitude) ? 'Amplitude' : null,
      playerEmitters.some((e) => !e.lockFrequency) ? 'Frequency' : null,
      playerEmitters.some((e) => !e.lockPosition) ? '2D Position' : null
    ]
      .filter(Boolean)
      .join(' · ') || 'Calibrated';

    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-intro-back" class="btn btn-sm" type="button">← Back</button>
            <div>
              <span class="badge badge-cyan">${cfg.code} · ${cfg.difficulty}</span>
              <h1 class="screen-heading" style="margin-top:0.25rem;">${cfg.name}</h1>
            </div>
          </div>
        </header>

        <div class="intro-layout">
          <div class="panel-glass vessel-stage bracketed">
            <canvas id="intro-vessel-canvas" class="vessel-canvas" width="340" height="320"></canvas>
            <span class="badge badge-neon">${primarySpec.name || speciesInfo.name}</span>
          </div>

          <section class="panel-metallic" style="padding:1.5rem;display:flex;flex-direction:column;gap:1rem;">
            <h2 class="section-heading">Chamber Briefing</h2>
            <p class="muted-copy">${cfg.summary}</p>
            <div class="hairline-divider"></div>

            <div class="modal-metrics-grid">
              <div class="summary-stat">
                <span class="telemetry-label">Specimen</span>
                <span class="telemetry-value" style="font-size:0.95rem;">${primarySpec.name || speciesInfo.name}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Stability Threshold</span>
                <span class="telemetry-value" style="color:var(--accent-neon);">RMS ≤ ${(primarySpec.calmThreshold ?? 0.24).toFixed(2)}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Emitter Array</span>
                <span class="telemetry-value" style="font-size:0.9rem;">${playerEmitters.length} Emitters · ${disturbanceCount} Disturbance</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Available Controls</span>
                <span class="telemetry-value" style="font-size:0.86rem;color:var(--accent-cyan);">${controlCaps}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Time Limit</span>
                <span class="telemetry-value">${cfg.timeLimit ? `${cfg.timeLimit}s` : 'Unlimited'}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Move Budget</span>
                <span class="telemetry-value">${cfg.moveLimit ? `${cfg.moveLimit} Moves` : `Par ${cfg.parMoves}`}</span>
              </div>
            </div>

            <div class="hairline-divider"></div>

            <div style="display:flex;gap:0.75rem;justify-content:flex-end;flex-wrap:wrap;">
              <button id="btn-intro-levels" class="btn" type="button">Level Select</button>
              <button id="btn-intro-start" class="btn btn-primary" type="button" style="min-width:160px;">
                ▶ Start Chamber
              </button>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btn-intro-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-intro-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-intro-start')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.GAMEPLAY, {
        levelId,
        guided: Boolean(params.guided || levelId === 1)
      });
    });

    const canvas = root.querySelector('#intro-vessel-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const render = (ms) => {
        const reduced = this.store.get().settings.reducedMotion;
        drawContainmentVessel(ctx, canvas.width, canvas.height, {
          species: speciesKey,
          state: 'vibrant',
          time: reduced ? 0 : ms * 0.001
        });
        this.rafId = window.requestAnimationFrame(render);
      };
      this.rafId = window.requestAnimationFrame(render);
    }
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
