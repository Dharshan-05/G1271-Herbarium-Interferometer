import { iconLock, iconStar } from '../ui/Icons.js';

/**
 * Reusable metallic level card for the 20-chamber Level Select grid.
 */
export function renderLevelCard({ lvl, isUnlocked, isSelected, stars, completed }) {
  return `
    <button
      type="button"
      class="panel-metallic level-card level-tile ${isUnlocked ? '' : 'is-locked'} ${isSelected ? 'is-selected' : ''}"
      data-level-id="${lvl.id}"
      aria-label="Level ${lvl.id}: ${lvl.name}${isUnlocked ? '' : ' (Locked)'}"
    >
      <span class="level-tile-num">${lvl.id}</span>
      ${
        isUnlocked
          ? `<div class="star-row">${[1, 2, 3].map((n) => iconStar(n <= stars, 13)).join('')}</div>`
          : `<span class="badge" style="padding:0.15rem 0.4rem;">${iconLock(12)}</span>`
      }
      ${completed ? `<span style="font-size:0.64rem;color:var(--accent-neon);font-family:var(--font-mono);">✓ CLEARED</span>` : ''}
    </button>
  `;
}
