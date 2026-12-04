/**
 * Confirmation modal guarding destructive progress resets.
 */
export class ResetConfirmOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, { onConfirm } = {}) {
    root.innerHTML = `
      <div class="panel-glass modal-card bracketed" role="document">
        <span class="badge badge-coral" style="align-self:flex-start;">Irreversible Action</span>
        <h2 class="screen-heading">Reset Laboratory Progress?</h2>
        <p class="muted-copy">
          All unlocked chambers, star ratings, best scores, and achievement badges will be cleared.
          Audio and graphics preferences will be preserved.
        </p>
        <div class="hairline-divider"></div>
        <div class="modal-actions">
          <button id="btn-reset-cancel" class="btn" type="button">Keep Progress</button>
          <button id="btn-reset-confirm" class="btn btn-danger" type="button">Confirm Reset</button>
        </div>
      </div>
    `;

    root.querySelector('#btn-reset-cancel')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
    });

    root.querySelector('#btn-reset-confirm')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onConfirm) onConfirm();
    });
  }

  unmount() {}
}
