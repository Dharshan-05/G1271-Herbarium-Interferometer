/**
 * Bespoke SVG icon catalog and Herbarium Interferometer brand emblem.
 */

export function renderEmblem(size = 56) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="29" stroke="#2EFF96" stroke-opacity="0.45" stroke-width="1.5" />
      <circle cx="32" cy="32" r="22" stroke="#29F2FF" stroke-opacity="0.32" stroke-dasharray="4 3" stroke-width="1.2" />
      <path d="M12 32 C19 18, 26 46, 32 32 C38 18, 45 46, 52 32" stroke="#29F2FF" stroke-width="2" stroke-linecap="round" />
      <path d="M12 32 C19 46, 26 18, 32 32 C38 46, 45 18, 52 32" stroke="#2EFF96" stroke-width="2" stroke-linecap="round" />
      <path d="M32 14 C36 22, 36 28, 32 32 C28 28, 28 22, 32 14 Z" fill="#2EFF96" fill-opacity="0.32" stroke="#2EFF96" stroke-width="1.3" />
      <circle cx="32" cy="32" r="4.2" fill="#F5C451" />
    </svg>
  `;
}

export function iconStar(lit = false, size = 16) {
  return `
    <svg class="star-icon ${lit ? 'is-lit' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${lit ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  `;
}

export function iconLock(size = 16) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  `;
}

export function iconPause(size = 18) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  `;
}

export function iconReset(size = 18) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  `;
}

export function iconSound(muted = false, size = 18) {
  if (muted) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5z" />
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </svg>
    `;
  }
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  `;
}

export function iconTrophy(size = 20) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  `;
}
