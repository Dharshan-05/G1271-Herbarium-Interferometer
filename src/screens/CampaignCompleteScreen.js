import { SCREENS } from '../config/constants.js';
import { iconStar, renderEmblem } from '../ui/Icons.js';

/**
 * Campaign Completion Screen — Celebrates stabilizing all 20 Herbarium Chambers.
 */
export class CampaignCompleteScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
  }

  mount(root) {
    const summary = this.store.getSummary();
    const totalStars = summary.totalStars;
    const totalScore = summary.totalScore;
    const completedCount = summary.completedCount;

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div class="gp-brand">
            ${renderEmblem(36)}
            <div class="gp-brand-text">
              <span class="gp-brand-title">G1271</span>
              <span class="gp-brand-sub">Herbarium Interferometer</span>
            </div>
          </div>
        </header>

        <div class="lab-scroll-body" style="display:flex;align-items:center;">
          <section class="holo-panel holo-panel--emerald center-stage-card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
            <span class="label-meta text-emerald">ALL 20 CHAMBERS STABILIZED</span>
            <h1 class="menu-title" style="font-size:clamp(1.7rem,3.2vw,2.5rem);">CAMPAIGN COMPLETE</h1>
            <p style="color:var(--text-secondary);max-width:540px;line-height:1.55;">
              Every botanical specimen across the Herbarium Interferometer has reached acoustic equilibrium. Harmonic containment is fully restored.
            </p>

            <div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center;margin:6px 0;">
              <div class="holo-panel" style="padding:12px 22px;display:flex;flex-direction:column;gap:4px;">
                <span class="label-meta">TOTAL STARS</span>
                <span class="mono text-gold" style="font-size:1.35rem;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
                  ${iconStar(true, 18)} ${totalStars} / 60
                </span>
              </div>
              <div class="holo-panel" style="padding:12px 22px;display:flex;flex-direction:column;gap:4px;">
                <span class="label-meta">CHAMBERS</span>
                <span class="mono text-cyan" style="font-size:1.35rem;font-weight:700;">${completedCount} / 20</span>
              </div>
              <div class="holo-panel" style="padding:12px 22px;display:flex;flex-direction:column;gap:4px;">
                <span class="label-meta">CAMPAIGN SCORE</span>
                <span class="mono text-emerald" style="font-size:1.35rem;font-weight:700;">${totalScore}</span>
              </div>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
              <button type="button" class="btn btn-emerald" id="btn-cc-levels">REPLAY CHAMBERS</button>
              <button type="button" class="btn btn-metal" id="btn-cc-achievements">VIEW ACHIEVEMENTS</button>
              <button type="button" class="btn btn-ghost" id="btn-cc-menu">MAIN MENU</button>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btn-cc-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
    root.querySelector('#btn-cc-achievements')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.ACHIEVEMENTS);
    });
    root.querySelector('#btn-cc-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }
}
