import { SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { SpecimenChamber } from '../components/SpecimenChamber.js';
import { iconPlay, renderEmblem } from '../ui/Icons.js';

/**
 * Chamber Introduction Screen — Pre-calibration briefing before entering Gameplay.
 */
export class ChamberIntroScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.specimenChamber = null;
  }

  mount(root, params = {}) {
    const levelId = params.levelId || this.store.get().currentLevelId || 1;
    this.store.patch({ currentLevelId: levelId });
    const cfg = getLevelConfig(levelId);
    const primary = (cfg.specimens || cfg.payloads || [])[0] || {
      name: 'Fern Spore',
      species: 'fern',
      calmThreshold: 0.26
    };
    const playerEmitters = (cfg.emitters || []).filter((e) => !e.isDisturbance);
    const disturbances = (cfg.emitters || []).filter((e) => e.isDisturbance);
    const chamberNum = String(cfg.id).padStart(2, '0');

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="button" class="btn btn-metal" id="btn-ci-back">← CHAMBERS</button>
            ${renderEmblem(34)}
            <div>
              <span class="label-meta text-cyan">CHAMBER ${chamberNum} BRIEFING</span>
              <h2 class="font-display" style="font-size:1.2rem;">${cfg.name}</h2>
            </div>
          </div>
          <span class="hud-capsule label-meta text-emerald">${cfg.difficulty}</span>
        </header>

        <div class="lab-scroll-body" style="display:flex;align-items:center;">
          <section class="holo-panel center-stage-card" style="display:grid;grid-template-columns:220px 1fr;gap:22px;align-items:center;">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div class="specimen-chamber-box" style="height:170px;">
                <canvas id="ci-specimen-canvas" style="width:100%;height:100%;"></canvas>
              </div>
              <span class="label-meta text-center text-emerald" style="text-align:center;">${primary.name}</span>
            </div>

            <div style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <span class="label-meta text-cyan">MISSION OBJECTIVE</span>
                <p style="margin-top:6px;color:var(--text-primary);font-size:0.96rem;line-height:1.5;">
                  ${cfg.summary}
                </p>
                ${
                  cfg.tutorialHint
                    ? `<p style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(41,242,255,0.08);border:1px solid rgba(41,242,255,0.25);font-size:0.82rem;color:var(--text-secondary);">${cfg.tutorialHint}</p>`
                    : ''
                }
              </div>

              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                <div class="telemetry-row" style="flex-direction:column;align-items:flex-start;">
                  <span class="label-meta" style="font-size:0.6rem;">Player Emitters</span>
                  <span class="mono text-cyan" style="font-weight:700;">${playerEmitters.length}</span>
                </div>
                <div class="telemetry-row" style="flex-direction:column;align-items:flex-start;">
                  <span class="label-meta" style="font-size:0.6rem;">Disturbances</span>
                  <span class="mono text-red" style="font-weight:700;">${disturbances.length}</span>
                </div>
                <div class="telemetry-row" style="flex-direction:column;align-items:flex-start;">
                  <span class="label-meta" style="font-size:0.6rem;">Target RMS</span>
                  <span class="mono text-emerald" style="font-weight:700;">≤ ${primary.calmThreshold.toFixed(2)}</span>
                </div>
              </div>

              <div style="display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:4px;">
                <button type="button" class="btn btn-emerald" id="btn-ci-launch" style="padding:11px 24px;">
                  ${iconPlay(15)}
                  <span>INITIALIZE CHAMBER</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#ci-specimen-canvas');
    this.specimenChamber = new SpecimenChamber(canvas, {
      ...primary,
      regionRms: 0.45,
      isCalm: false,
      isLocked: false,
      holdProgress: 0,
      holdRequired: primary.holdRequired || 1.6,
      jitterX: 0,
      jitterY: 0
    });

    const start = performance.now();
    const loop = (now) => {
      this.specimenChamber?.render((now - start) * 0.001);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);

    root.querySelector('#btn-ci-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
    root.querySelector('#btn-ci-launch')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId });
    });
  }

  unmount() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
