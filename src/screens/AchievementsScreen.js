import { SCREENS } from '../config/constants.js';
import { ACHIEVEMENT_CATALOG } from '../progression/achievementsCatalog.js';
import { iconStar, renderEmblem } from '../ui/Icons.js';

/**
 * Achievements Screen — Botanical Research & Calibration Milestones.
 */
export class AchievementsScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
  }

  mount(root) {
    const achievements = this.store.get().progress.achievements || {};
    const unlockedCount = Object.keys(achievements).length;

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="button" class="btn btn-metal" id="btn-ach-back">← MENU</button>
            ${renderEmblem(34)}
            <div>
              <span class="label-meta text-cyan">RESEARCH MILESTONES</span>
              <h2 class="font-display" style="font-size:1.2rem;">ACHIEVEMENTS</h2>
            </div>
          </div>
          <div class="hud-capsule">
            <span class="mono text-emerald" style="font-weight:700;">${unlockedCount} / ${ACHIEVEMENT_CATALOG.length} UNLOCKED</span>
          </div>
        </header>

        <div class="lab-scroll-body">
          <div class="cards-grid-2">
            ${ACHIEVEMENT_CATALOG.map((ach) => {
              const unlocked = Boolean(achievements[ach.id]);
              return `
                <article class="holo-panel ${unlocked ? 'holo-panel--emerald' : ''}" style="padding:14px 16px;display:flex;align-items:center;gap:14px;opacity:${unlocked ? 1 : 0.6};">
                  <div style="width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(4,14,28,0.85);border:1px solid ${unlocked ? 'var(--accent-emerald)' : 'rgba(148,182,218,0.25)'};flex-shrink:0;">
                    ${iconStar(unlocked, 20)}
                  </div>
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong style="font-size:0.95rem;">${ach.title}</strong>
                      <span class="label-meta" style="font-size:0.58rem;color:${unlocked ? 'var(--accent-emerald)' : 'var(--text-muted)'};">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
                    </div>
                    <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:3px;">${ach.description}</p>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-ach-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }
}
