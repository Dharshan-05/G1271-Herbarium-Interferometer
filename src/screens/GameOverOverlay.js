import { SCREENS } from '../config/constants.js';

/**
 * Game Over modal explaining the exact physics or constraint failure cause.
 */
export class GameOverOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, { levelId = 1, reason = 'Specimen containment destabilized.', onRetry } = {}) {
    root.innerHTML = `
      <div class="panel-glass modal-card bracketed" role="document">
        <div class="control-header">
          <span class="badge badge-coral">Containment Fault</span>
          <span class="font-mono muted-copy" style="font-size:0.78rem;">Chamber ${String(levelId).padStart(2, '0')}</span>
        </div>
        <h2 class="screen-heading">Resonance Lost</h2>
        <p class="muted-copy" style="color:#ffd3da;">${reason}</p>
        <div class="hairline-divider"></div>
        <div class="modal-actions">
          <button id="btn-over-menu" class="btn" type="button">Main Menu</button>
          <button id="btn-over-levels" class="btn" type="button">Level Select</button>
          <button id="btn-over-retry" class="btn btn-primary" type="button">Retry Chamber</button>
        </div>
      </div>
    `;

    root.querySelector('#btn-over-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelector('#btn-over-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-over-retry')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onRetry) onRetry();
    });
  }

  unmount() {}
}
