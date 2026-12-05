/**
 * Reusable spatial wave color legend and live lock-status footer bar.
 */
export function renderWaveLegend() {
  return `
    <div class="panel-metallic arena-bottom-bar">
      <div style="display:flex;align-items:center;gap:0.95rem;flex-wrap:wrap;font-size:0.76rem;color:var(--text-secondary);">
        <span><span style="color:#FF365D;">●</span> Disturbance</span>
        <span><span style="color:#00E5FF;">●</span> Emitter A</span>
        <span><span style="color:#9B43FF;">●</span> Emitter B</span>
        <span><span style="color:#00FF85;">■</span> Target Zone</span>
      </div>
      <span id="hud-lock-status" class="badge badge-amber" aria-live="polite">Calibrating Field</span>
    </div>
  `;
}
