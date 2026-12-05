import {
  computeSpatialTransmission,
  degToRad,
  distanceAttenuation,
  radialDistance
} from '../physics/SpatialWaveMath.js';
import { drawArenaSpecimen } from './BotanicalSpecimenRenderer.js';

const WAVE_COLORS = Object.freeze({
  red: '#FF4D6D',
  blue: '#38BDF8',
  cyan: '#29F2FF',
  violet: '#A855F7',
  emerald: '#2EFF96',
  amber: '#F5C451'
});

/**
 * Spatial 2D wave-interference arena renderer.
 * Draws the mathematical 2D wave intensity field, concentric radial wavefronts,
 * 2D obstacles, target stabilization zone, metallic emitter pods, and botanical specimens.
 */
export class SpatialWaveRenderer {
  constructor(canvas, store, particles = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.particles = particles;
    this.width = 720;
    this.height = 520;
    this.dpr = 1;
    this.viewport = { x: 24, y: 24, w: 672, h: 472 };

    // Offscreen low-res buffer for smooth 60fps 2D interference shader
    this._fieldCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this._fieldCtx = this._fieldCanvas ? this._fieldCanvas.getContext('2d') : null;
    this._imageData = null;
    this._activeCache = [];
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const { graphicsQuality } = this.store.get().settings;
    const maxDpr = graphicsQuality === 'low' ? 1 : graphicsQuality === 'balanced' ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const padX = 0;
    const padY = 0;
    this.viewport = {
      x: padX,
      y: padY,
      w: Math.max(120, this.width - padX * 2),
      h: Math.max(120, this.height - padY * 2)
    };
  }

  toPxX(domainX) {
    return this.viewport.x + (domainX / 100) * this.viewport.w;
  }

  toPxY(domainY) {
    return this.viewport.y + (domainY / 100) * this.viewport.h;
  }

  clientToDomain(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const dx = Math.max(6, Math.min(94, ((lx - this.viewport.x) / this.viewport.w) * 100));
    const dy = Math.max(8, Math.min(92, ((ly - this.viewport.y) / this.viewport.h) * 100));
    return { x: dx, y: dy };
  }

  hitTestPlayerEmitter(clientX, clientY, playerEmitters) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    for (let i = 0; i < playerEmitters.length; i += 1) {
      const px = this.toPxX(playerEmitters[i].x);
      const py = this.toPxY(playerEmitters[i].y ?? 50);
      if (Math.hypot(lx - px, ly - py) <= 26) return i;
    }
    return -1;
  }

  render(sim, selectedPlayerEmitterIndex = 0) {
    const ctx = this.ctx;
    if (!ctx) return;

    const { graphicsQuality } = this.store.get().settings;
    const highQuality = graphicsQuality !== 'low';

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. 2D Mathematical Interference Intensity Field
    this.renderFieldBuffer(ctx, sim, graphicsQuality);

    // 2. Futuristic Laboratory Coordinate Grid
    this.renderArenaGrid(ctx);

    // 3. Radial Concentric Wavefront Rings per Active Emitter
    this.renderWavefrontRings(ctx, sim, highQuality);

    // 4. Target Stabilization Region Brackets
    this.renderTargetZones(ctx, sim.specimens, sim.simTime);

    // 5. 2D Obstacles & Attenuation Baffles
    this.renderObstacles(ctx, sim.obstacles, sim.simTime);

    // 6. Metallic Emitter Devices
    this.renderEmitters(ctx, sim.emitters, sim.simTime, selectedPlayerEmitterIndex);

    // 7. Botanical Specimens
    for (const sp of sim.specimens) {
      const px = this.toPxX(sp.x) + sp.jitterX;
      const py = this.toPxY(sp.y) + sp.jitterY;
      drawArenaSpecimen(ctx, px, py, sp, sim.simTime);
    }

    // 8. Particle Effects Overlay
    if (this.particles && highQuality) {
      this.particles.renderSpatial(ctx, this.viewport);
    }
  }

  renderFieldBuffer(ctx, sim, quality) {
    if (!this._fieldCanvas || !this._fieldCtx) return;
    const hasObs = sim.obstacles && sim.obstacles.length > 0;
    const gw = quality === 'low' ? 92 : hasObs ? 120 : 156;
    const gh = quality === 'low' ? 66 : hasObs ? 86 : 110;

    if (this._fieldCanvas.width !== gw || this._fieldCanvas.height !== gh) {
      this._fieldCanvas.width = gw;
      this._fieldCanvas.height = gh;
      this._imageData = this._fieldCtx.createImageData(gw, gh);
    }

    const data = this._imageData.data;
    const t = sim.simTime;
    const emList = this._activeCache;
    emList.length = 0;

    for (let i = 0; i < sim.emitters.length; i += 1) {
      const em = sim.emitters[i];
      if (!em.enabled || em.amplitude <= 0) continue;
      const mod = em.modulationDepth
        ? 1 + em.modulationDepth * Math.sin((em.modulationFreq ?? 1.2) * t)
        : 1;
      emList.push({
        em,
        x: em.x,
        y: em.y ?? 50,
        amp: em.amplitude * mod,
        alpha: em.attenuationAlpha ?? 0.008,
        k: em.k,
        phaseShift: -em.omega * t + degToRad(em.phaseDeg)
      });
    }

    let ptr = 0;
    for (let py = 0; py < gh; py += 1) {
      const dy = ((py + 0.5) / gh) * 100;
      for (let px = 0; px < gw; px += 1) {
        const dx = ((px + 0.5) / gw) * 100;
        let wSum = 0;

        for (let i = 0; i < emList.length; i += 1) {
          const item = emList[i];
          const r = radialDistance(item.x, item.y, dx, dy);
          const atten = distanceAttenuation(r, item.alpha);
          const tau = hasObs ? computeSpatialTransmission(item.em, dx, dy, sim.obstacles, t) : 1;
          if (tau > 0) {
            wSum += item.amp * atten * tau * Math.sin(item.k * r + item.phaseShift);
          }
        }

        // Map instantaneous displacement W(x, y, t) to electric-blue/cyan (+), violet (-), and emerald calm node
        const clamped = Math.max(-1.8, Math.min(1.8, wSum));
        const mag = Math.abs(clamped) / 1.8;

        let rCol = 4;
        let gCol = 26;
        let bCol = 19;

        if (mag < 0.08) {
          // Destructive calm region glows subtle botanical emerald
          const calm = 1 - mag / 0.08;
          rCol = Math.round(5 + calm * 4);
          gCol = Math.round(24 + calm * 24);
          bCol = Math.round(18 + calm * 12);
        } else if (clamped >= 0) {
          // Electric blue -> cyan crest
          rCol = Math.round(6 + mag * 42);
          gCol = Math.round(24 + mag * 182);
          bCol = Math.round(20 + mag * 235);
        } else {
          // Deep emerald -> luminous violet trough
          rCol = Math.round(14 + mag * 164);
          gCol = Math.round(18 + mag * 48);
          bCol = Math.round(24 + mag * 224);
        }

        data[ptr] = rCol;
        data[ptr + 1] = gCol;
        data[ptr + 2] = bCol;
        data[ptr + 3] = 225;
        ptr += 4;
      }
    }

    this._fieldCtx.putImageData(this._imageData, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      this._fieldCanvas,
      this.viewport.x,
      this.viewport.y,
      this.viewport.w,
      this.viewport.h
    );
    ctx.restore();
  }

  renderArenaGrid(ctx) {
    const { x, y, w, h } = this.viewport;
    ctx.save();
    ctx.strokeStyle = 'rgba(46, 255, 150, 0.085)';
    ctx.lineWidth = 1;
    const cols = 10;
    const rows = 10;

    for (let i = 0; i <= cols; i += 1) {
      const gx = x + (i / cols) * w;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j += 1) {
      const gy = y + (j / rows) * h;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // Center crosshair emphasis
    ctx.strokeStyle = 'rgba(41, 242, 255, 0.16)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h);
    ctx.moveTo(x, y + h * 0.5);
    ctx.lineTo(x + w, y + h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(46, 255, 150, 0.25)';
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  renderWavefrontRings(ctx, sim, highQuality) {
    const pxPerUnit = Math.min(this.viewport.w, this.viewport.h) / 100;
    const maxRadiusUnits = 120;

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.viewport.x, this.viewport.y, this.viewport.w, this.viewport.h);
    ctx.clip();

    for (const em of sim.emitters) {
      if (!em.enabled || em.amplitude <= 0) continue;
      const cx = this.toPxX(em.x);
      const cy = this.toPxY(em.y ?? 50);
      const phi = degToRad(em.phaseDeg);
      const wavelength = (2 * Math.PI) / em.k;
      const baseColor = WAVE_COLORS[em.waveColor] || (em.isDisturbance ? WAVE_COLORS.red : WAVE_COLORS.blue);

      // Wavefront crest condition: k * r - omega * t + phi = pi/2 + 2*pi*n
      const phaseOffset = (em.omega * sim.simTime - phi + Math.PI * 0.5) / em.k;
      const firstR = ((phaseOffset % wavelength) + wavelength) % wavelength;

      ctx.strokeStyle = baseColor;
      ctx.lineWidth = highQuality ? (em.isDisturbance ? 1.5 : 1.75) : 1.1;
      ctx.setLineDash(em.isDisturbance ? [7, 5] : []);

      for (let r = firstR; r < maxRadiusUnits; r += wavelength) {
        const alpha = Math.max(0.08, (1 - r / maxRadiusUnits) * Math.min(0.72, em.amplitude * 0.45));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, r * pxPerUnit, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  renderTargetZones(ctx, specimens, simTime) {
    const scaleX = this.viewport.w / 100;
    const scaleY = this.viewport.h / 100;

    for (const sp of specimens) {
      const cx = this.toPxX(sp.targetX);
      const cy = this.toPxY(sp.targetY);
      const rx = sp.targetRadius * scaleX;
      const ry = sp.targetRadius * scaleY;
      const rCirc = Math.min(rx, ry);

      ctx.save();
      const pulse = 1 + Math.sin(simTime * 3) * 0.04;
      const color = sp.isLocked
        ? '#2EFF96'
        : sp.inTargetZone && sp.isCalm
        ? '#29F2FF'
        : '#2EFF96';

      // Soft emerald target glow square + circle matching Reference 3
      ctx.fillStyle = sp.isCalm ? 'rgba(46, 255, 150, 0.12)' : 'rgba(245, 196, 81, 0.06)';
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = sp.isCalm ? 0.92 : 0.62;
      ctx.strokeRect(cx - rx * pulse, cy - ry * pulse, rx * 2 * pulse, ry * 2 * pulse);

      ctx.beginPath();
      ctx.arc(cx, cy, rCirc * 0.92, 0, Math.PI * 2);
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalAlpha = 0.85;
      ctx.fillStyle = color;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET', cx, cy - ry - 6);
      ctx.restore();
    }
  }

  renderObstacles(ctx, obstacles, simTime) {
    for (const obs of obstacles) {
      const ox = this.toPxX(obs.getX(simTime));
      const oy = this.toPxY(obs.getY(simTime));
      const ow = Math.max(12, (obs.width / 100) * this.viewport.w);
      const oh = Math.max(16, (obs.height / 100) * this.viewport.h);
      const atten = obs.getAttenuation(simTime);

      ctx.save();
      const grad = ctx.createLinearGradient(ox - ow * 0.5, oy - oh * 0.5, ox + ow * 0.5, oy + oh * 0.5);
      grad.addColorStop(0, 'rgba(18, 48, 46, 0.92)');
      grad.addColorStop(0.5, 'rgba(32, 82, 86, 0.88)');
      grad.addColorStop(1, 'rgba(12, 34, 34, 0.95)');

      ctx.fillStyle = grad;
      ctx.strokeStyle = obs.blocksPayload ? '#FF5C77' : '#29F2FF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(ox - ow * 0.5, oy - oh * 0.5, ow, oh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dffeff';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(atten > 0 ? `-${Math.round(atten * 100)}%` : 'BARRIER', ox, oy - oh * 0.5 - 5);
      ctx.restore();
    }
  }

  renderEmitters(ctx, emitters, simTime, selectedPlayerEmitterIndex) {
    let playerIdx = 0;

    for (const em of emitters) {
      const px = this.toPxX(em.x);
      const py = this.toPxY(em.y ?? 50);
      const isPlayer = !em.isDisturbance;
      const isSelected = isPlayer && playerIdx === selectedPlayerEmitterIndex;
      if (isPlayer) playerIdx += 1;

      const color = !em.enabled
        ? '#5F8273'
        : WAVE_COLORS[em.waveColor] || (em.isDisturbance ? WAVE_COLORS.red : WAVE_COLORS.blue);

      ctx.save();
      if (em.isDisturbance) {
        const pulse = 1 + Math.sin(simTime * 4.5) * 0.12;
        ctx.beginPath();
        ctx.arc(px, py, 20 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 77, 109, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (isSelected) {
        const pulse = 1 + Math.sin(simTime * 5) * 0.09;
        ctx.beginPath();
        ctx.arc(px, py, 21 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(46, 255, 150, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Metallic square-beveled emitter pod matching Reference 3
      ctx.fillStyle = 'rgba(7, 22, 18, 0.95)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px - 14, py - 14, 28, 28, 7);
      ctx.fill();
      ctx.stroke();

      // Inner phase core & rotating phase vector needle
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = em.enabled ? color : '#3A5248';
      ctx.fill();

      const phiRad = degToRad(em.phaseDeg);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(phiRad) * 12, py + Math.sin(phiRad) * 12);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Emitter label & live telemetry
      ctx.fillStyle = isSelected ? '#2EFF96' : color;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(em.label, px, py + 25);
      ctx.fillStyle = 'rgba(234, 247, 240, 0.78)';
      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillText(`${em.phaseDeg}° · ${Math.round(em.amplitude * 100)}%`, px, py + 36);
      ctx.restore();
    }
  }
}
