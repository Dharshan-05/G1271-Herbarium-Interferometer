import { GAME_META, SCREENS } from '../config/constants.js';
import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';
import { iconStar } from '../ui/Icons.js';

/**
 * Victory modal matching the reference sheet:
 * Three glowing stars at top, stabilized green specimen containment cylinder on left,
 * Score / Time / Accuracy breakdown and Next Level / Replay / Main Menu controls.
 */
export class LevelCompleteOverlay {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
    this.rafId = null;
  }

  mount(root, { result, onReplay } = {}) {
    const levelId = result?.levelId ?? 1;
    const score = result?.score ?? 0;
    const stars = result?.stars ?? 1;
    const timeTaken = result?.timeTaken ?? 0;
    const accuracy = result?.accuracy ?? 0;
    const moves = result?.moves ?? 0;
    const species = result?.species || 'fern';
    const hasNext = levelId < GAME_META.totalLevels;

    root.innerHTML = `
      <div class="panel-glass modal-card modal-card-wide bracketed" role="document">
        <div style="display:flex;flex-direction:column;align-items:center;gap:0.45rem;">
          <div class="star-row" aria-label="${stars} out of 3 stars">
            ${[1, 2, 3].map((n) => iconStar(n <= stars, 30)).join('')}
          </div>
          <h2 class="screen-heading">LEVEL COMPLETED! · Chamber ${String(levelId).padStart(2, '0')} Stabilized</h2>
        </div>

        <div class="modal-split">
          <div class="panel-metallic" style="padding:0.5rem;display:flex;flex-direction:column;align-items:center;">
            <canvas id="victory-vessel-canvas" width="180" height="200"></canvas>
            <span class="badge badge-neon" style="margin-top:0.25rem;">Specimen Stabilized</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            <p class="muted-copy" style="font-size:0.86rem;">
              Destructive interference calmed the target region and locked the botanical specimen.
            </p>
            <div class="modal-metrics-grid">
              <div class="summary-stat">
                <span class="telemetry-label">Score</span>
                <span class="telemetry-value" style="color:var(--accent-neon);">${score.toLocaleString()}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Accuracy</span>
                <span class="telemetry-value" style="color:var(--accent-cyan);">${accuracy.toFixed(1)}%</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Time</span>
                <span class="telemetry-value">${timeTaken.toFixed(1)}s</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Adjustments</span>
                <span class="telemetry-value">${moves} ${moves === 1 ? 'move' : 'moves'}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="hairline-divider"></div>

        <div class="modal-actions">
          <button id="btn-complete-menu" class="btn" type="button">MAIN MENU</button>
          <button id="btn-complete-replay" class="btn" type="button">REPLAY</button>
          ${
            hasNext
              ? `<button id="btn-complete-next" class="btn btn-primary" type="button">NEXT LEVEL</button>`
              : `<button id="btn-complete-campaign" class="btn btn-primary" type="button">CAMPAIGN COMPLETE</button>`
          }
        </div>
      </div>
    `;

    const canvas = root.querySelector('#victory-vessel-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const loop = (ms) => {
        drawContainmentVessel(ctx, canvas.width, canvas.height, {
          species,
          state: 'stabilized',
          time: ms * 0.001
        });
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    }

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

    root.querySelector('#btn-complete-campaign')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.CAMPAIGN_COMPLETE);
    });
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
