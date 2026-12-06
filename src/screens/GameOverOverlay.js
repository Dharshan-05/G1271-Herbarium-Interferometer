import { SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';
import { iconReset } from '../ui/Icons.js';

/**
 * Failure Overlay Modal — Displayed when time limit or move limit expires.
 */
export class GameOverOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, params = {}) {
    const levelId = params.levelId || 1;
    const cfg = getLevelConfig(levelId);
    const reason = params.reason || 'Containment equilibrium was not achieved in time.';

    root.innerHTML = `
      <div class="modal-card modal-card--red" style="display:flex;flex-direction:column;gap:14px;text-align:center;">
        <span class="label-meta text-red">CONTAINMENT FAILURE</span>
        <h2 class="font-display" style="font-size:1.4rem;">CHAMBER ${String(levelId).padStart(2, '0')} UNSTABLE</h2>
        <p class="text-secondary" style="font-size:0.86rem;">${cfg.name}</p>

        <div class="holo-panel" style="padding:12px 14px;border-color:rgba(255,59,92,0.4);">
          <p style="font-size:0.88rem;color:#fecdd3;line-height:1.45;">${reason}</p>
        </div>

        <div style="display:flex;flex-direction:column;gap:9px;margin-top:4px;">
          <button type="button" class="btn btn-emerald" id="btn-fail-retry">
            ${iconReset(15)}
            <span>RETRY CHAMBER</span>
          </button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
            <button type="button" class="btn btn-metal" id="btn-fail-levels">CHAMBERS</button>
            <button type="button" class="btn btn-ghost" id="btn-fail-menu">MAIN MENU</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-fail-retry')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId });
    });

    root.querySelector('#btn-fail-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-fail-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }
}
