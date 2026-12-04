import { SCREENS } from '../config/constants.js';
import { renderEmblem } from '../ui/Icons.js';

/**
 * Pause overlay modal matching the reference sheet:
 * Transparent dark-emerald panel with botanical crest and stacked Resume/Restart/Settings/Level Select/Main Menu.
 */
export class PauseOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, { onResume, onRestart } = {}) {
    root.innerHTML = `
      <div class="panel-glass modal-card bracketed" role="document">
        <div class="control-header">
          <div style="display:flex;align-items:center;gap:0.6rem;">
            ${renderEmblem(30)}
            <span class="badge badge-cyan">Simulation Paused</span>
          </div>
          <span class="font-mono muted-copy" style="font-size:0.78rem;">ESC to resume</span>
        </div>
        <h2 class="screen-heading" style="text-align:center;">GAME PAUSED</h2>
        <p class="muted-copy" style="text-align:center;">Wave propagation and specimen telemetry are suspended.</p>
        <div class="hairline-divider"></div>
        <div style="display:flex;flex-direction:column;gap:0.6rem;">
          <button id="btn-pause-resume" class="btn btn-primary" type="button">RESUME</button>
          <button id="btn-pause-restart" class="btn" type="button">RESTART</button>
          <button id="btn-pause-settings" class="btn" type="button">SETTINGS</button>
          <button id="btn-pause-levels" class="btn" type="button">LEVEL SELECT</button>
          <button id="btn-pause-menu" class="btn btn-danger" type="button">MAIN MENU</button>
        </div>
      </div>
    `;

    root.querySelector('#btn-pause-resume')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onResume) onResume();
    });

    root.querySelector('#btn-pause-restart')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onRestart) onRestart();
    });

    root.querySelector('#btn-pause-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.SETTINGS, { returnToGameplay: true });
    });

    root.querySelector('#btn-pause-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }

  unmount() {}
}
