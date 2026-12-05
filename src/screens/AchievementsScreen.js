import { SCREENS } from '../config/constants.js';
import { ACHIEVEMENT_CATALOG } from '../progression/achievementsCatalog.js';
import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';
import { iconTrophy } from '../ui/Icons.js';

/**
 * Achievements screen matching the reference sheet:
 * Scrollable achievement cards with unlocked badges on left,
 * and glass containment specimen + overall completion telemetry on right.
 */
export class AchievementsScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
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
            <button id="btn-ach-back" class="btn btn-sm" type="button">← Back</button>
            <div>
              <h1 class="screen-heading">ACHIEVEMENTS</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Botanical discoveries, precision cancellations, and chamber milestones.</p>
            </div>
          </div>
        </header>

        <div class="achievements-split">
          <div class="achievements-grid">
            ${ACHIEVEMENT_CATALOG.map((item) => {
              const timestamp = unlocked[item.id];
              const isUnlocked = Boolean(timestamp);
              return `
                <article class="panel-glass achievement-card ${isUnlocked ? '' : 'is-locked'}">
                  <div style="color:${isUnlocked ? 'var(--accent-amber)' : 'var(--text-muted)'};padding-top:2px;">
                    ${iconTrophy(22)}
                  </div>
                  <div style="display:flex;flex-direction:column;gap:0.25rem;flex:1;">
                    <div class="control-header">
                      <strong>${item.title}</strong>
                      <span class="badge ${isUnlocked ? 'badge-neon' : ''}">${isUnlocked ? '✓ Unlocked' : 'Locked'}</span>
                    </div>
                    <p class="muted-copy" style="font-size:0.82rem;">${item.description}</p>
                    ${item.reward ? `<span class="font-mono" style="font-size:0.72rem;color:var(--accent-cyan);">Reward: ${item.reward}</span>` : ''}
                  </div>
                </article>
              `;
            }).join('')}
          </div>

          <aside class="panel-metallic vessel-stage bracketed" style="min-height:360px;">
            <canvas id="ach-vessel-canvas" width="240" height="240"></canvas>
            <div style="text-align:center;">
              <div class="telemetry-value" style="font-size:2rem;color:var(--accent-neon);">${pct}%</div>
              <div class="telemetry-label">Overall Progress (${unlockedCount} / ${totalCount})</div>
            </div>
          </aside>
        </div>
      </div>
    `;

    root.querySelector('#btn-ach-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    const canvas = root.querySelector('#ach-vessel-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const loop = (ms) => {
        const reduced = this.store.get().settings.reducedMotion;
        drawContainmentVessel(ctx, canvas.width, canvas.height, {
          species: 'fern',
          state: unlockedCount > 0 ? 'stabilized' : 'vibrant',
          time: reduced ? 0 : ms * 0.001
        });
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    }
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
