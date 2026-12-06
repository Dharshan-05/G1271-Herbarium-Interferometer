import { SCREENS } from '../config/constants.js';
import { getLevelConfig } from '../levels/levels.js';

/**
 * Pause Overlay Modal.
 */
export class PauseOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, params = {}) {
    const levelId = params.levelId || 1;
    const cfg = getLevelConfig(levelId);

    root.innerHTML = `
      <div class="modal-card" style="display:flex;flex-direction:column;gap:14px;text-align:center;">
        <span class="label-meta text-cyan">CHAMBER ${String(levelId).padStart(2, '0')} · SUSPENDED</span>
        <h2 class="font-display" style="font-size:1.4rem;">SIMULATION PAUSED</h2>
        <p class="text-secondary" style="font-size:0.86rem;">${cfg.name}</p>

        <div style="display:flex;flex-direction:column;gap:9px;margin-top:6px;">
          <button type="button" class="btn btn-emerald" id="btn-pause-resume">RESUME</button>
          <button type="button" class="btn btn-metal" id="btn-pause-restart">RESTART CHAMBER</button>
          <button type="button" class="btn btn-metal" id="btn-pause-settings">SETTINGS</button>
          <button type="button" class="btn btn-metal" id="btn-pause-levels">CHAMBER SELECT</button>
          <button type="button" class="btn btn-ghost" id="btn-pause-menu">MAIN MENU</button>
        </div>
      </div>
    `;

    root.querySelector('#btn-pause-resume')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      params.onResume?.();
    });
    root.querySelector('#btn-pause-restart')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      params.onRestart?.();
    });
    root.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.SETTINGS, { returnTo: SCREENS.GAMEPLAY, levelId });
    });
    root.querySelector('#btn-pause-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
    root.querySelector('#btn-pause-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }
}
