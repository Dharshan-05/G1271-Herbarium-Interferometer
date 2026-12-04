import { GAME_META, SCREENS } from '../config/constants.js';
import { iconStar } from '../ui/Icons.js';

/**
 * Victory modal displayed when all chamber payloads achieve harmonic equilibrium.
 */
export class LevelCompleteOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root, { result, onReplay } = {}) {
    const levelId = result?.levelId ?? 1;
    const score = result?.score ?? 0;
    const stars = result?.stars ?? 1;
    const timeTaken = result?.timeTaken ?? 0;
    const accuracy = result?.accuracy ?? 0;
    const moves = result?.moves ?? 0;
    const hasNext = levelId < GAME_META.totalLevels;

    root.innerHTML = `
      <div class="panel-glass modal-card bracketed" role="document">
        <div class="control-header">
          <span class="badge badge-neon">Equilibrium Locked</span>
          <div class="star-row" aria-label="${stars} out of 3 stars">
            ${[1, 2, 3].map((n) => iconStar(n <= stars, 22)).join('')}
          </div>
        </div>
        <h2 class="screen-heading">Chamber ${String(levelId).padStart(2, '0')} Stabilized</h2>
        <p class="muted-copy">
          Destructive interference successfully calmed chamber ripples and centered the botanical payload.
        </p>

        <div class="modal-metrics-grid">
          <div class="summary-stat">
            <span class="telemetry-label">Score</span>
            <span class="telemetry-value" style="color:var(--accent-neon);">${score.toLocaleString()}</span>
          </div>
          <div class="summary-stat">
            <span class="telemetry-label">Cancellation Accuracy</span>
            <span class="telemetry-value" style="color:var(--accent-cyan);">${accuracy.toFixed(1)}%</span>
          </div>
          <div class="summary-stat">
            <span class="telemetry-label">Time Taken</span>
            <span class="telemetry-value">${timeTaken.toFixed(1)}s</span>
          </div>
          <div class="summary-stat">
            <span class="telemetry-label">Adjustments</span>
            <span class="telemetry-value">${moves} ${moves === 1 ? 'move' : 'moves'}</span>
          </div>
        </div>

        <div class="hairline-divider"></div>

        <div class="modal-actions">
          <button id="btn-complete-menu" class="btn" type="button">Main Menu</button>
          <button id="btn-complete-replay" class="btn" type="button">Replay</button>
          ${
            hasNext
              ? `<button id="btn-complete-next" class="btn btn-primary" type="button">Next Chamber</button>`
              : `<button id="btn-complete-levels" class="btn btn-primary" type="button">All Chambers</button>`
          }
        </div>
      </div>
    `;

    root.querySelector('#btn-complete-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelector('#btn-complete-replay')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.closeOverlay();
      if (onReplay) onReplay();
    });

    root.querySelector('#btn-complete-next')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: levelId + 1 });
    });

    root.querySelector('#btn-complete-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
  }

  unmount() {}
}
