import { GAME_META, SCREENS } from '../config/constants.js';
import { SpecimenChamber } from '../components/SpecimenChamber.js';
import { renderEmblem } from '../ui/Icons.js';

/**
 * SCREEN 11 — Complete Campaign Completion screen shown after conquering Chamber 20.
 */
export class CampaignCompleteScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.chamber = null;
  }

  mount(root) {
    const summary = this.store.getSummary();

    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            ${renderEmblem(38)}
            <div>
              <span class="badge badge-neon">CAMPAIGN COMPLETE</span>
              <h1 class="screen-heading" style="margin-top:0.2rem;">Grand Herbarium Stabilized</h1>
            </div>
          </div>
        </header>

        <div class="intro-layout">
          <div class="panel-glass vessel-stage bracketed">
            <canvas id="campaign-vessel-canvas" class="vessel-canvas" width="340" height="320"></canvas>
            <span class="badge badge-neon">Quantum Bloom · Equilibrium Achieved</span>
          </div>

          <section class="panel-metallic" style="padding:1.5rem;display:flex;flex-direction:column;gap:1rem;">
            <h2 class="section-heading">Final Laboratory Report</h2>
            <p class="muted-copy">
              Every specimen across all ${GAME_META.totalLevels} interferometer chambers has been brought into harmonic stillness.
            </p>
            <div class="modal-metrics-grid">
              <div class="summary-stat">
                <span class="telemetry-label">Chambers Cleared</span>
                <span class="telemetry-value" style="color:var(--accent-neon);">${summary.completedCount} / ${GAME_META.totalLevels}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Total Stars</span>
                <span class="telemetry-value" style="color:var(--accent-amber);">${summary.totalStars} / ${summary.maxStars}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Total Score</span>
                <span class="telemetry-value" style="color:var(--accent-cyan);">${summary.totalScore.toLocaleString()}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Achievements</span>
                <span class="telemetry-value">${summary.unlockedAchievements} / 14</span>
              </div>
            </div>
            <div class="hairline-divider"></div>
            <div style="display:flex;gap:0.75rem;justify-content:flex-end;flex-wrap:wrap;">
              <button id="btn-camp-menu" class="btn" type="button">Main Menu</button>
              <button id="btn-camp-levels" class="btn" type="button">Level Select</button>
              <button id="btn-camp-replay" class="btn btn-primary" type="button">Replay Campaign</button>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btn-camp-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
    root.querySelector('#btn-camp-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
    root.querySelector('#btn-camp-replay')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: 1, guided: true });
    });

    this.chamber = new SpecimenChamber(root.querySelector('#campaign-vessel-canvas'), this.store, {
      species: 'quantum',
      state: 'stabilized'
    });
    this.chamber.start();
  }

  unmount() {
    this.chamber?.stop();
    this.chamber = null;
  }
}
