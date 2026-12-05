import { GAME_META } from '../config/constants.js';
import { iconPause, iconSound, iconStar, renderEmblem } from '../ui/Icons.js';

/**
 * Reusable top laboratory HUD header for the Gameplay Arena.
 */
export function renderGameHeader({ levelConfig, primarySpec, muted, movesDisplay }) {
  return `
    <header class="panel-glass gameplay-hud-top" aria-label="Chamber Telemetry">
      <div style="display:flex;align-items:center;gap:0.65rem;">
        ${renderEmblem(34)}
        <div>
          <div style="display:flex;align-items:center;gap:0.5rem;">
            <span class="badge badge-cyan font-mono">LEVEL ${levelConfig.id} / ${GAME_META.totalLevels}</span>
            <strong style="font-size:0.95rem;">${levelConfig.name}</strong>
          </div>
          <div class="muted-copy" style="font-size:0.74rem;">${levelConfig.difficulty} · ${primarySpec.name}</div>
        </div>
      </div>

      <div class="hud-metrics">
        <div class="hud-metric-item">
          <span class="telemetry-label">Stars</span>
          <span id="hud-stars" class="star-row">${[1, 2, 3].map((n) => iconStar(n <= 3, 15)).join('')}</span>
        </div>
        <div class="hud-metric-item">
          <span class="telemetry-label">Score</span>
          <span id="hud-score" class="telemetry-value">0</span>
        </div>
        <div class="hud-metric-item">
          <span class="telemetry-label">${levelConfig.timeLimit ? 'Remaining' : 'Time'}</span>
          <span id="hud-timer" class="telemetry-value">0.0s</span>
        </div>
        <div class="hud-metric-item">
          <span class="telemetry-label">Moves</span>
          <span id="hud-moves" class="telemetry-value">${movesDisplay}</span>
        </div>
      </div>

      <div class="hud-actions">
        <button id="btn-hud-sound" class="btn btn-icon" type="button" aria-label="Toggle mute" title="Mute / Unmute">${iconSound(muted)}</button>
        <button id="btn-hud-settings" class="btn btn-sm" type="button" title="Settings">Settings</button>
        <button id="btn-hud-pause" class="btn btn-icon" type="button" aria-label="Pause simulation" title="Pause (Esc)">${iconPause()}</button>
      </div>
    </header>
  `;
}
