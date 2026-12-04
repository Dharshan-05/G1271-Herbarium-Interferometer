import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { degToRad } from '../physics/WaveMath.js';

/**
 * Renders chamber entities: target equilibrium brackets, moving botanical glass baffles,
 * emitter transducers with phase vectors, and botanical specimen payloads.
 */
export class EntityRenderer {
  /**
   * Map chamber coordinate [0..100] to canvas X pixel.
   */
  toPxX(domainX, viewport) {
    return viewport.x + (domainX / PHYSICS_DEFAULTS.domainLength) * viewport.w;
  }

  /**
   * Render all chamber targets, obstacles, emitters, and payloads.
   */
  render(ctx, viewport, sim, selectedPlayerEmitterIndex = 0) {
    this.renderTargetZones(ctx, viewport, sim.payloads);
    this.renderObstacles(ctx, viewport, sim.obstacles, sim.simTime);
    this.renderEmitters(ctx, viewport, sim.emitters, sim.simTime, selectedPlayerEmitterIndex);
    this.renderPayloads(ctx, viewport, sim.payloads, sim.simTime);
  }

  renderTargetZones(ctx, viewport, payloads) {
    const { midY, h } = viewport;
    for (const payload of payloads) {
      const cx = this.toPxX(payload.targetX, viewport);
      const halfSpan = (payload.tolerance / PHYSICS_DEFAULTS.domainLength) * viewport.w;
      const boxTop = midY - h * 0.25;
      const boxH = h * 0.5;

      ctx.save();
      ctx.fillStyle = payload.inTargetZone && payload.isCalm
        ? 'rgba(46, 255, 150, 0.09)'
        : 'rgba(245, 196, 81, 0.06)';
      ctx.fillRect(cx - halfSpan, boxTop, halfSpan * 2, boxH);

      // Metallic precision brackets
      ctx.strokeStyle = payload.isLocked
        ? '#2EFF96'
        : payload.inTargetZone && payload.isCalm
        ? 'rgba(46, 255, 150, 0.85)'
        : 'rgba(245, 196, 81, 0.72)';
      ctx.lineWidth = 2;

      const arm = 10;
      // Left bracket
      ctx.beginPath();
      ctx.moveTo(cx - halfSpan + arm, boxTop);
      ctx.lineTo(cx - halfSpan, boxTop);
      ctx.lineTo(cx - halfSpan, boxTop + boxH);
      ctx.lineTo(cx - halfSpan + arm, boxTop + boxH);
      ctx.stroke();

      // Right bracket
      ctx.beginPath();
      ctx.moveTo(cx + halfSpan - arm, boxTop);
      ctx.lineTo(cx + halfSpan, boxTop);
      ctx.lineTo(cx + halfSpan, boxTop + boxH);
      ctx.lineTo(cx + halfSpan - arm, boxTop + boxH);
      ctx.stroke();

      // Target label
      ctx.fillStyle = 'rgba(245, 196, 81, 0.85)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET', cx, boxTop - 7);
      ctx.restore();
    }
  }

  renderObstacles(ctx, viewport, obstacles, simTime) {
    const { midY, h } = viewport;
    for (const obs of obstacles) {
      const ox = this.toPxX(obs.getX(simTime), viewport);
      const ow = Math.max(8, (obs.width / PHYSICS_DEFAULTS.domainLength) * viewport.w);
      const oh = h * 0.62;
      const top = midY - oh * 0.5;
      const atten = obs.getAttenuation(simTime);

      ctx.save();
      const grad = ctx.createLinearGradient(ox - ow * 0.5, top, ox + ow * 0.5, top + oh);
      grad.addColorStop(0, `rgba(41, 242, 255, ${0.18 + atten * 0.25})`);
      grad.addColorStop(0.5, `rgba(18, 66, 56, ${0.42 + atten * 0.35})`);
      grad.addColorStop(1, `rgba(41, 242, 255, ${0.18 + atten * 0.25})`);

      ctx.fillStyle = grad;
      ctx.strokeStyle = obs.blocksPayload ? 'rgba(255, 92, 119, 0.72)' : 'rgba(41, 242, 255, 0.65)';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(ox - ow * 0.5, top, ow, oh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dffeff';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`-${Math.round(atten * 100)}%`, ox, top - 6);
      ctx.restore();
    }
  }

  renderEmitters(ctx, viewport, emitters, simTime, selectedPlayerEmitterIndex) {
    let playerIdx = 0;
    const topY = viewport.y + 34;
    const botY = viewport.y + viewport.h - 28;

    for (const em of emitters) {
      const px = this.toPxX(em.x, viewport);
      const isPlayer = !em.isDisturbance;
      const isSelected = isPlayer && playerIdx === selectedPlayerEmitterIndex;
      const py = isPlayer ? botY : topY;
      if (isPlayer) playerIdx += 1;

      const color = em.isDisturbance
        ? '#F5C451'
        : em.enabled
        ? isSelected
          ? '#2EFF96'
          : '#29F2FF'
        : '#5F8273';

      ctx.save();
      // Vertical optical beam guide
      ctx.strokeStyle = em.isDisturbance
        ? 'rgba(245, 196, 81, 0.22)'
        : em.enabled
        ? 'rgba(41, 242, 255, 0.22)'
        : 'rgba(95, 130, 115, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, viewport.midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Selection halo
      if (isSelected) {
        const pulse = 1 + Math.sin(simTime * 5) * 0.1;
        ctx.beginPath();
        ctx.arc(px, py, 19 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(46, 255, 150, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Emitter housing
      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 20, 15, 0.94)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Phase vector indicator needle
      const phiRad = degToRad(em.phaseDeg);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(phiRad) * 10, py + Math.sin(phiRad) * 10);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = color;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(em.label, px, isPlayer ? py + 21 : py - 17);
      ctx.restore();
    }
  }

  renderPayloads(ctx, viewport, payloads, simTime) {
    const { midY } = viewport;
    for (const p of payloads) {
      const px = this.toPxX(p.x, viewport) + p.jitterOffset;
      const py = midY;
      const lockRatio = p.getLockRatio();
      const baseColor = p.isLocked
        ? '#2EFF96'
        : p.inTargetZone && p.isCalm
        ? '#29F2FF'
        : '#F5C451';

      ctx.save();
      // Calm aura glow
      const glowRadius = 26 + Math.sin(simTime * 3) * 2;
      const grad = ctx.createRadialGradient(px, py, 4, px, py, glowRadius);
      grad.addColorStop(0, p.isCalm ? 'rgba(46, 255, 150, 0.34)' : 'rgba(255, 92, 119, 0.28)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Outer containment ring + lock progress arc
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(158, 192, 177, 0.26)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (lockRatio > 0) {
        ctx.beginPath();
        ctx.arc(px, py, 16, -Math.PI * 0.5, -Math.PI * 0.5 + lockRatio * Math.PI * 2);
        ctx.strokeStyle = '#2EFF96';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Botanical seed/leaf core silhouette
      ctx.fillStyle = 'rgba(7, 24, 18, 0.92)';
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner bioluminescent leaf bud
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.moveTo(px, py - 7);
      ctx.quadraticCurveTo(px + 6, py - 1, px, py + 7);
      ctx.quadraticCurveTo(px - 6, py - 1, px, py - 7);
      ctx.fill();

      ctx.restore();
    }
  }
}
