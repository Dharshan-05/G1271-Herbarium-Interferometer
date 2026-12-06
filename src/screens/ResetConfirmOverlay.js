import { SCREENS } from '../config/constants.js';

/**
 * Reset Save Data Confirmation Overlay Modal.
 */
export class ResetConfirmOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root) {
    root.innerHTML = `
      <div class="modal-card modal-card--red" style="display:flex;flex-direction:column;gap:14px;text-align:center;">
        <span class="label-meta text-red">CONFIRM DATA WIPE</span>
        <h2 class="font-display" style="font-size:1.3rem;">RESET ALL PROGRESS?</h2>
        <p class="text-secondary" style="font-size:0.86rem;line-height:1.45;">
          This will clear all unlocked chambers, star ratings, best scores, and achievements. Audio and display settings will be preserved.
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px;">
          <button type="button" class="btn btn-metal" id="btn-rc-cancel">CANCEL</button>
          <button type="button" class="btn btn-danger" id="btn-rc-confirm">CONFIRM RESET</button>
        </div>
      </div>
    `;

    root.querySelector('#btn-rc-cancel')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
    });

    root.querySelector('#btn-rc-confirm')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.eventBus.emit('progress:reset');
      this.sceneManager.closeOverlay();
      this.eventBus.emit('toast:show', {
        title: 'Progress Reset',
        message: 'Campaign progress has been cleared.',
        tone: 'cyan'
      });
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
  }
}
