import { SCREENS } from '../config/constants.js';

/**
 * Pause overlay modal offering Resume, Restart, Settings, and Main Menu actions.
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
          <span class="badge badge-cyan">Simulation Paused</span>
          <span class="font-mono muted-copy" style="font-size:0.78rem;">ESC to resume</span>
        </div>
        <h2 class="screen-heading">Interferometer Standby</h2>
        <p class="muted-copy">Wave propagation and specimen telemetry are suspended.</p>
        <div class="hairline-divider"></div>
        <div style="display:flex;flex-direction:column;gap:0.65rem;">
          <button id="btn-pause-resume" class="btn btn-primary" type="button">Resume Simulation</button>
          <button id="btn-pause-restart" class="btn" type="button">Restart Chamber</button>
          <button id="btn-pause-levels" class="btn" type="button">Level Selection</button>
          <button id="btn-pause-settings" class="btn" type="button">Settings</button>
          <button id="btn-pause-menu" class="btn btn-danger" type="button">Return to Main Menu</button>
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
