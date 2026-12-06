import { drawArenaSpecimen } from '../render/BotanicalSpecimenRenderer.js';

/**
 * Renders a live glowing cylindrical botanical specimen chamber preview
 * inside the Left Mission Objective panel or Chamber Intro screen.
 */
export class SpecimenChamber {
  constructor(canvas, specimen = null) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext('2d') || null;
    this.specimen = specimen || {
      name: 'Fern Spore',
      species: 'fern',
      calmThreshold: 0.26,
      regionRms: 0.5,
      isCalm: false,
      isLocked: false,
      holdProgress: 0,
      holdRequired: 1.6,
      jitterX: 0,
      jitterY: 0,
      getLockRatio() {
        return Math.min(1, (this.holdProgress || 0) / (this.holdRequired || 1.6));
      }
    };
  }

  setSpecimen(specimen) {
    if (specimen) this.specimen = specimen;
  }

  render(simTime = 0) {
    const canvas = this.canvas;
    const ctx = this.ctx;
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width || 220));
    const h = Math.max(100, Math.round(rect.height || 126));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;

    // Glowing glass containment cylinder silhouette
    ctx.save();
    const cylW = Math.min(w * 0.62, 118);
    const cylH = h * 0.78;
    const left = cx - cylW * 0.5;
    const top = cy - cylH * 0.48;

    const glassGrad = ctx.createLinearGradient(left, top, left + cylW, top);
    glassGrad.addColorStop(0, 'rgba(41, 242, 255, 0.22)');
    glassGrad.addColorStop(0.25, 'rgba(46, 255, 150, 0.06)');
    glassGrad.addColorStop(0.75, 'rgba(41, 242, 255, 0.05)');
    glassGrad.addColorStop(1, 'rgba(41, 242, 255, 0.24)');

    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = 'rgba(41, 242, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(left, top, cylW, cylH, 10);
    ctx.fill();
    ctx.stroke();

    // Glowing top & bottom cylinder rims
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, top + 6, cylW * 0.48, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pedestal base glow
    const baseGrad = ctx.createRadialGradient(cx, top + cylH - 8, 4, cx, top + cylH - 8, cylW * 0.55);
    baseGrad.addColorStop(0, 'rgba(46, 255, 150, 0.48)');
    baseGrad.addColorStop(1, 'rgba(41, 242, 255, 0)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.ellipse(cx, top + cylH - 8, cylW * 0.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw botanical specimen inside the chamber
    const jx = this.specimen.isCalm ? 0 : Math.sin(simTime * 14) * 1.4;
    const jy = this.specimen.isCalm ? 0 : Math.cos(simTime * 11) * 0.9;
    const previewSpec = {
      ...this.specimen,
      jitterX: jx,
      jitterY: jy,
      getLockRatio: () =>
        typeof this.specimen.getLockRatio === 'function'
          ? this.specimen.getLockRatio()
          : Math.min(1, (this.specimen.holdProgress || 0) / (this.specimen.holdRequired || 1.6)),
      getHealthState: () =>
        typeof this.specimen.getHealthState === 'function'
          ? this.specimen.getHealthState()
          : this.specimen.isLocked
          ? 'stable'
          : this.specimen.isCalm
          ? 'stabilizing'
          : 'unstable'
    };
    drawArenaSpecimen(ctx, cx + jx, cy + 4 + jy, previewSpec, simTime);
    ctx.restore();
  }
}
