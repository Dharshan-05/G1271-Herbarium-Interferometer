/**
 * Reusable Target Zone stability indicator card for the Gameplay right panel.
 */
export function renderStabilityIndicator(specimens) {
  return `
    <div class="control-header">
      <span class="section-heading">Target Zone</span>
      <span class="telemetry-label">${specimens.length > 1 ? `${specimens.length} Specimens` : specimens[0]?.name || 'Specimen'}</span>
    </div>
    ${specimens
      .map((sp) => {
        const lockPct = Math.round(sp.getLockRatio() * 100);
        const stateText = sp.isLocked
          ? 'Locked'
          : sp.inTargetZone && sp.isCalm
          ? `Stabilizing ${lockPct}%`
          : sp.isCalm
          ? 'Stable'
          : 'Unstable';
        const badgeCls = sp.isLocked
          ? 'badge-neon'
          : sp.inTargetZone && sp.isCalm
          ? 'badge-cyan'
          : sp.isCalm
          ? 'badge-neon'
          : 'badge-coral';

        return `
          <div style="display:flex;flex-direction:column;gap:0.25rem;">
            <div class="control-header">
              <span style="font-size:0.78rem;font-weight:600;">${sp.name}</span>
              <span class="badge ${badgeCls}">${stateText}</span>
            </div>
            <div class="control-header muted-copy" style="font-size:0.73rem;">
              <span>Stability: ${Math.round(sp.stabilityPercent)}%</span>
              <span>Current RMS: ${sp.regionRms.toFixed(2)} / Req ≤ ${sp.calmThreshold.toFixed(2)}</span>
            </div>
            <div style="height:6px;border-radius:999px;background:rgba(124,214,174,0.14);overflow:hidden;">
              <div style="height:100%;width:${lockPct}%;background:linear-gradient(90deg,var(--accent-cyan),var(--accent-neon));"></div>
            </div>
          </div>
        `;
      })
      .join('')}
  `;
}
