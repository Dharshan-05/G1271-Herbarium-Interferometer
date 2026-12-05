import { SCREENS } from '../config/constants.js';
import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';

/**
 * Failure modal matching the reference sheet:
 * Wilted red-lit glass containment cylinder on left, clear failure explanation
 * and disturbance percentage readout on right, with Retry / Level Select / Main Menu.
 */
export class GameOverOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
    this.rafId = null;
  }

  mount(root, { levelId = 1, reason = 'Stabilization failed! Keep adjusting the waves.', disturbancePercent = 0, regionRms = null, species = 'fern', onRetry } = {}) {
    root.innerHTML = `
      <div class="panel-glass modal-card modal-card-wide bracketed" role="document">
        <div class="control-header">
          <span class="badge badge-coral">Containment Fault</span>
          <span class="font-mono muted-copy" style="font-size:0.78rem;">Chamber ${String(levelId).padStart(2, '0')}</span>
        </div>

        <h2 class="screen-heading" style="color:#ffd3da;">GAME OVER · Resonance Lost</h2>

        <div class="modal-split">
          <div class="panel-metallic" style="padding:0.5rem;display:flex;flex-direction:column;align-items:center;">
            <canvas id="gameover-vessel-canvas" width="180" height="200"></canvas>
            <span class="badge badge-coral" style="margin-top:0.25rem;">Disturbance: ${disturbancePercent.toFixed(1)}%</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            <p class="muted-copy" style="color:#ffd3da;">${reason}</p>
            ${regionRms !== null ? `<div class="badge badge-amber font-mono" style="align-self:flex-start;">Measured Target RMS: ${regionRms.toFixed(2)}</div>` : ''}
            <p class="muted-copy" style="font-size:0.84rem;">
              Tip: Match wave amplitude to distance-attenuated disturbance and align phase to cancel waves at the target zone.
            </p>
          </div>
        </div>

        <div class="hairline-divider"></div>
        <div class="modal-actions">
          <button id="btn-over-menu" class="btn" type="button">MAIN MENU</button>
          <button id="btn-over-levels" class="btn" type="button">LEVEL SELECT</button>
          <button id="btn-over-reset" class="btn" type="button">RESET</button>
          <button id="btn-over-retry" class="btn btn-primary" type="button">RETRY</button>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#gameover-vessel-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const loop = (ms) => {
        drawContainmentVessel(ctx, canvas.width, canvas.height, {
          species,
          state: 'wilted',
          time: ms * 0.001
        });
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    }

    root.querySelector('#btn-over-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelector('#btn-over-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    const retryHandler = () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onRetry) onRetry();
    };
    root.querySelector('#btn-over-reset')?.addEventListener('click', retryHandler);
    root.querySelector('#btn-over-retry')?.addEventListener('click', retryHandler);
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
