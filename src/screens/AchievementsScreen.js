import { SCREENS } from '../config/constants.js';
import { ACHIEVEMENT_CATALOG } from '../progression/achievementsCatalog.js';
import { iconTrophy } from '../ui/Icons.js';

/**
 * Achievements screen listing locked and unlocked laboratory milestones
 * along with overall completion progress.
 */
export class AchievementsScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
  }

  mount(root) {
    const unlocked = this.store.get().progress.achievements || {};
    const unlockedCount = Object.keys(unlocked).length;
    const totalCount = ACHIEVEMENT_CATALOG.length;
    const pct = Math.round((unlockedCount / totalCount) * 100);

    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-ach-back" class="btn btn-sm" type="button">Back to Menu</button>
            <div>
              <h1 class="screen-heading">Laboratory Achievements</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Milestones earned across harmonic cancellation and specimen stabilization.</p>
            </div>
          </div>
          <div class="panel-metallic" style="padding:0.6rem 1rem;display:flex;align-items:center;gap:0.85rem;">
            <span class="telemetry-label">Completion</span>
            <span class="telemetry-value" style="color:var(--accent-neon);">${unlockedCount} / ${totalCount} (${pct}%)</span>
          </div>
        </header>

        <div class="panel-metallic" style="height:10px;border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--accent-neon),var(--accent-cyan));transition:width 300ms ease;"></div>
        </div>

        <div class="achievements-grid">
          ${ACHIEVEMENT_CATALOG.map((item) => {
            const timestamp = unlocked[item.id];
            const isUnlocked = Boolean(timestamp);
            return `
              <article class="panel-glass achievement-card ${isUnlocked ? '' : 'is-locked'}">
                <div style="color:${isUnlocked ? 'var(--accent-amber)' : 'var(--text-muted)'};padding-top:2px;">
                  ${iconTrophy(24)}
                </div>
                <div style="display:flex;flex-direction:column;gap:0.25rem;flex:1;">
                  <div class="control-header">
                    <strong>${item.title}</strong>
                    <span class="badge ${isUnlocked ? 'badge-neon' : ''}">${isUnlocked ? 'Unlocked' : 'Locked'}</span>
                  </div>
                  <p class="muted-copy" style="font-size:0.84rem;">${item.description}</p>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;

    root.querySelector('#btn-ach-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }

  unmount() {}
}
