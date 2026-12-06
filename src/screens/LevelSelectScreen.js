import { SCREENS } from '../config/constants.js';
import { ALL_LEVELS } from '../levels/levels.js';
import { iconStar, renderEmblem } from '../ui/Icons.js';

const TIERS = [
  { id: 'all', label: 'All 20 Chambers', range: [1, 20] },
  { id: 't1', label: 'Tier I · Foundation (01–05)', range: [1, 5] },
  { id: 't2', label: 'Tier II · Interference (06–10)', range: [6, 10] },
  { id: 't3', label: 'Tier III · Refraction (11–15)', range: [11, 15] },
  { id: 't4', label: 'Tier IV · Mastery (16–20)', range: [16, 20] }
];

/**
 * Level Selection Screen — 20 Chambers across 4 Difficulty Tiers.
 */
export class LevelSelectScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.activeTier = 'all';
  }

  mount(root) {
    this._render(root);
  }

  _render(root) {
    const { progress, currentLevelId } = this.store.get();
    const summary = this.store.getSummary();
    const highest = progress.unlockedLevel || 1;
    const activeLvl = currentLevelId || progress.currentLevelId || 1;
    const totalStars = summary.totalStars;
    const tierObj = TIERS.find((t) => t.id === this.activeTier) || TIERS[0];
    const [minId, maxId] = tierObj.range;
    const visibleLevels = ALL_LEVELS.filter((lvl) => lvl.id >= minId && lvl.id <= maxId);

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="button" class="btn btn-metal" id="btn-ls-back">← MENU</button>
            ${renderEmblem(34)}
            <div>
              <span class="label-meta text-cyan">CHAMBER DIRECTORY</span>
              <h2 class="font-display" style="font-size:1.2rem;">SELECT INTERFEROMETER CHAMBER</h2>
            </div>
          </div>
          <div class="hud-capsule">
            <span class="mono text-emerald" style="font-size:0.8rem;font-weight:700;">${summary.completedCount} / 20</span>
            <span class="mono text-gold" style="display:inline-flex;align-items:center;gap:5px;font-weight:700;">
              ${iconStar(true, 16)} ${totalStars} / 60
            </span>
          </div>
        </header>

        <div class="tier-tabs" role="tablist" aria-label="Chamber Tiers">
          ${TIERS.map(
            (t) => `<button type="button" class="tier-tab ${t.id === this.activeTier ? 'is-active' : ''}" data-tier="${t.id}">${t.label}</button>`
          ).join('')}
        </div>

        <div class="lab-scroll-body">
          <div class="chamber-grid">
            ${visibleLevels
              .map((lvl) => {
                const unlocked = lvl.id <= highest;
                const rec = progress.completedLevels?.[lvl.id];
                const completed = Boolean(rec);
                const isCurrent = lvl.id === activeLvl && unlocked && !completed;
                const stars = rec?.stars || 0;
                const best = rec?.bestScore || 0;
                const num = String(lvl.id).padStart(2, '0');
                const statusLabel = !unlocked
                  ? 'LOCKED'
                  : completed
                  ? `BEST ${best}`
                  : isCurrent
                  ? 'ACTIVE'
                  : 'READY';
                const statusClass = !unlocked
                  ? 'text-muted'
                  : completed
                  ? 'text-emerald'
                  : isCurrent
                  ? 'text-cyan'
                  : 'text-secondary';
                return `
                  <button
                    type="button"
                    class="holo-panel ${completed ? 'holo-panel--emerald' : ''} chamber-card ${unlocked ? '' : 'is-locked'}"
                    data-level-id="${lvl.id}"
                    ${unlocked ? '' : 'disabled'}
                  >
                    <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                      <span class="mono text-cyan" style="font-weight:700;font-size:0.86rem;">CHAMBER ${num}</span>
                      <span class="label-meta" style="font-size:0.6rem;">${completed ? 'COMPLETED' : lvl.difficulty}</span>
                    </div>
                    <strong style="font-size:0.98rem;color:var(--text-primary);">${lvl.name}</strong>
                    <p style="font-size:0.78rem;color:var(--text-secondary);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                      ${lvl.summary}
                    </p>
                    <div style="display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:auto;padding-top:6px;border-top:1px solid rgba(41,242,255,0.14);">
                      <span style="display:inline-flex;gap:3px;">
                        ${iconStar(stars >= 1, 14)}${iconStar(stars >= 2, 14)}${iconStar(stars >= 3, 14)}
                      </span>
                      <span class="mono ${statusClass}" style="font-size:0.74rem;font-weight:700;">
                        ${statusLabel}
                      </span>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-ls-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelectorAll('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTier = btn.dataset.tier;
        this.eventBus.emit('ui:click');
        this._render(root);
      });
    });

    root.querySelectorAll('[data-level-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const levelId = Number(card.dataset.levelId);
        this.eventBus.emit('ui:click');
        this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId });
      });
    });
  }
}
