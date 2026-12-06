import { GAME_META, SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { iconPlay, iconStar } from '../ui/Icons.js';

/**
 * Victory Overlay Modal — Displays star rating, score breakdown, and Next Chamber CTA.
 */
export class LevelCompleteOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, params = {}) {
    const res = params.result || {
      levelId: 1,
      stars: 3,
      score: 1000,
      accuracy: 95,
      timeTaken: 12.4,
      moves: 3,
      breakdown: { base: 400, accuracyBonus: 300, timeBonus: 200, moveBonus: 100 }
    };
    const cfg = getLevelConfig(res.levelId);
    const isFinal = res.levelId >= GAME_META.totalLevels;

    root.innerHTML = `
      <div class="modal-card modal-card--emerald" style="display:flex;flex-direction:column;gap:14px;text-align:center;">
        <span class="label-meta text-emerald">SPECIMEN STABILIZED</span>
        <h2 class="font-display" style="font-size:1.45rem;">CHAMBER ${String(res.levelId).padStart(2, '0')} COMPLETE</h2>
        <p class="text-secondary" style="font-size:0.86rem;">${cfg.name}</p>

        <div style="display:flex;justify-content:center;gap:10px;margin:4px 0;">
          ${iconStar(res.stars >= 1, 34)}
          ${iconStar(res.stars >= 2, 34)}
          ${iconStar(res.stars >= 3, 34)}
        </div>

        <div class="holo-panel" style="padding:12px 14px;display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left;">
          <div><span class="label-meta" style="font-size:0.6rem;">FINAL SCORE</span><div class="mono text-emerald" style="font-size:1.25rem;font-weight:700;">${res.score}</div></div>
          <div><span class="label-meta" style="font-size:0.6rem;">CANCELLATION</span><div class="mono text-cyan" style="font-size:1.25rem;font-weight:700;">${Math.round(res.accuracy)}%</div></div>
          <div><span class="label-meta" style="font-size:0.6rem;">TIME</span><div class="mono">${Number(res.timeTaken).toFixed(1)}s</div></div>
          <div><span class="label-meta" style="font-size:0.6rem;">MOVES</span><div class="mono">${res.moves}</div></div>
        </div>

        <div style="display:flex;flex-direction:column;gap:9px;margin-top:4px;">
          <button type="button" class="btn btn-emerald" id="btn-win-next">
            ${iconPlay(15)}
            <span>${isFinal ? 'VIEW CAMPAIGN COMPLETION' : `NEXT · CHAMBER ${String(res.levelId + 1).padStart(2, '0')}`}</span>
          </button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
            <button type="button" class="btn btn-metal" id="btn-win-replay">REPLAY</button>
            <button type="button" class="btn btn-ghost" id="btn-win-levels">CHAMBERS</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-win-next')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (isFinal) {
        this.sceneManager.navigate(SCREENS.CAMPAIGN_COMPLETE);
      } else {
        this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId: res.levelId + 1 });
      }
    });

    root.querySelector('#btn-win-replay')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: res.levelId });
    });

    root.querySelector('#btn-win-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
  }
}
