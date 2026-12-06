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
    this._visualEmitters = new Map();
    this._pulses = [];
    this._targetPulses = [];
    this.panX = 0;
    this.panY = 0;
  }

  triggerEmitterPulse(emitterId, color = '#29F2FF') {
    this._pulses.push({ emitterId, age: 0, maxAge: 0.55, color });
  }

  triggerTargetPulse(domainX = 50, domainY = 50, color = '#2EFF96') {
    this._targetPulses.push({ x: domainX, y: domainY, age: 0, maxAge: 0.9, color });
  }

  panBy(dx, dy) {
    this.panX = Math.max(-18, Math.min(18, this.panX + dx));
    this.panY = Math.max(-18, Math.min(18, this.panY + dy));
  }

  resetPan() {
    this.panX = 0;
    this.panY = 0;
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
    return this.viewport.x + ((domainX - this.panX) / 100) * this.viewport.w;
  }

  toPxY(domainY) {
    return this.viewport.y + ((domainY - this.panY) / 100) * this.viewport.h;
  }

  clientToDomain(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const dx = Math.max(6, Math.min(94, ((lx - this.viewport.x) / this.viewport.w) * 100 + this.panX));
    const dy = Math.max(8, Math.min(92, ((ly - this.viewport.y) / this.viewport.h) * 100 + this.panY));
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

    // 6. Metallic Emitter Devices & Activation Pulses
    this.renderEmitterPulses(ctx, sim.emitters);
    this.renderTargetPulses(ctx);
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
    const gw = quality === 'low' ? 104 : hasObs ? 160 : 216;
    const gh = quality === 'low' ? 74 : hasObs ? 114 : 154;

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
      const dy = ((py + 0.5) / gh) * 100 + this.panY;
      for (let px = 0; px < gw; px += 1) {
        const dx = ((px + 0.5) / gw) * 100 + this.panX;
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

        // Map instantaneous displacement W(x, y, t) to crisp dark-navy optical chamber + sharp constructive crests + emerald cancellation nodes
        const clamped = Math.max(-1.8, Math.min(1.8, wSum));
        const mag = Math.abs(clamped) / 1.8;

        let rCol = 3;
        let gCol = 9;
        let bCol = 22;

        if (mag < 0.055) {
          // Clear destructive cancellation region (subtle emerald node glow)
          const calm = 1 - mag / 0.055;
          rCol = Math.round(4 + calm * 8);
          gCol = Math.round(14 + calm * 44);
          bCol = Math.round(24 + calm * 22);
        } else if (clamped >= 0) {
          // Sharp electric cyan/blue wave crest (high exponent eliminates cloudiness)
          const crest = Math.pow(mag, 1.9);
          rCol = Math.round(3 + crest * 28);
          gCol = Math.round(10 + crest * 145);
          bCol = Math.round(24 + crest * 205);
        } else {
          // Sharp electric violet trough
          const trough = Math.pow(mag, 1.9);
          rCol = Math.round(8 + trough * 125);
          gCol = Math.round(9 + trough * 24);
          bCol = Math.round(24 + trough * 185);
        }

        data[ptr] = rCol;
        data[ptr + 1] = gCol;
        data[ptr + 2] = bCol;
        data[ptr + 3] = 175;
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
    const cols = 16;
    const rows = 10;

    for (let i = 0; i <= cols; i += 1) {
      const gx = x + (i / cols) * w;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(41, 242, 255, 0.16)' : 'rgba(41, 242, 255, 0.065)';
      ctx.lineWidth = i % 4 === 0 ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j += 1) {
      const gy = y + (j / rows) * h;
      ctx.strokeStyle = j % 2 === 0 ? 'rgba(41, 242, 255, 0.14)' : 'rgba(41, 242, 255, 0.06)';
      ctx.lineWidth = j % 2 === 0 ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // Center crosshair emphasis
    const cx = this.toPxX(50);
    const cy = this.toPxY(50);
    ctx.strokeStyle = 'rgba(46, 255, 150, 0.24)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + h);
    ctx.moveTo(x, cy);
    ctx.lineTo(x + w, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  renderWavefrontRings(ctx, sim, highQuality) {
    const pxPerUnit = Math.min(this.viewport.w, this.viewport.h) / 100;
    const maxRadiusUnits = 125;

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.viewport.x, this.viewport.y, this.viewport.w, this.viewport.h);
    ctx.clip();

    for (const em of sim.emitters) {
      if (!em.enabled || em.amplitude <= 0) continue;

      // Smooth visual interpolation for phase/amplitude changes while preserving exact physics
      let vis = this._visualEmitters.get(em.id);
      if (!vis) {
        vis = { phaseDeg: em.phaseDeg, amplitude: em.amplitude };
        this._visualEmitters.set(em.id, vis);
      } else {
        const diff = ((em.phaseDeg - vis.phaseDeg + 540) % 360) - 180;
        vis.phaseDeg = (vis.phaseDeg + diff * 0.35 + 360) % 360;
        vis.amplitude += (em.amplitude - vis.amplitude) * 0.35;
      }

      const cx = this.toPxX(em.x);
      const cy = this.toPxY(em.y ?? 50);
      const phi = degToRad(vis.phaseDeg);
      const wavelength = (2 * Math.PI) / em.k;
      const baseColor = WAVE_COLORS[em.waveColor] || (em.isDisturbance ? WAVE_COLORS.red : WAVE_COLORS.cyan);

      // Wavefront crest condition: k * r - omega * t + phi = pi/2 + 2*pi*n
      const phaseOffset = (em.omega * sim.simTime - phi + Math.PI * 0.5) / em.k;
      const firstR = ((phaseOffset % wavelength) + wavelength) % wavelength;

      for (let r = firstR; r < maxRadiusUnits; r += wavelength) {
        const falloff = Math.max(0.08, 1 - r / maxRadiusUnits);
        const ampBoost = Math.min(1, vis.amplitude * 0.72);
        const radiusPx = r * pxPerUnit;

        if (highQuality) {
          // Soft additive halo pass
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = em.isDisturbance ? 4.5 : 5.5;
          ctx.globalAlpha = falloff * ampBoost * 0.26;
          ctx.setLineDash(em.isDisturbance ? [8, 5] : []);
          ctx.beginPath();
          ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Crisp luminous wavefront core
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = em.isDisturbance ? 1.7 : 2.0;
        ctx.globalAlpha = falloff * ampBoost * (em.isDisturbance ? 0.78 : 0.85);
        ctx.setLineDash(em.isDisturbance ? [8, 5] : []);
        ctx.beginPath();
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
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

      // Glowing emerald 3D glass containment cube + TARGET pill badge
      const boxW = Math.max(rx * 2, 88);
      const boxH = Math.max(ry * 2, 88);
      const boxGrad = ctx.createLinearGradient(cx - boxW * 0.5, cy - boxH * 0.5, cx + boxW * 0.5, cy + boxH * 0.5);
      boxGrad.addColorStop(0, sp.isCalm ? 'rgba(46, 255, 150, 0.22)' : 'rgba(41, 242, 255, 0.14)');
      boxGrad.addColorStop(0.5, 'rgba(4, 18, 28, 0.24)');
      boxGrad.addColorStop(1, 'rgba(46, 255, 150, 0.18)');
      ctx.fillStyle = boxGrad;
      ctx.beginPath();
      ctx.roundRect(cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 10);
      ctx.fill();

      // Subtle glass specular diagonal sheen
      ctx.fillStyle = 'rgba(200, 250, 255, 0.07)';
      ctx.beginPath();
      ctx.moveTo(cx - boxW * 0.42, cy - boxH * 0.46);
      ctx.lineTo(cx - boxW * 0.14, cy - boxH * 0.46);
      ctx.lineTo(cx - boxW * 0.42, cy - boxH * 0.12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.globalAlpha = sp.isCalm ? 0.96 : 0.76;
      ctx.beginPath();
      ctx.roundRect(cx - (boxW * 0.5) * pulse, cy - (boxH * 0.5) * pulse, boxW * pulse, boxH * pulse, 10);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(cx, cy, rCirc * 0.88, 0, Math.PI * 2);
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // TARGET pill badge
      const pillW = 68;
      const pillH = 19;
      const pillY = cy - boxH * 0.5 - 10;
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = 'rgba(4, 28, 22, 0.95)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - pillW * 0.5, pillY - pillH * 0.5, pillW, pillH, 9.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#eafff5';
      ctx.font = '700 10px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TARGET', cx, pillY + 0.5);
      ctx.restore();
    }
  }

  renderEmitterPulses(ctx, emitters) {
    if (!this._pulses.length) return;
    for (let i = this._pulses.length - 1; i >= 0; i -= 1) {
      const p = this._pulses[i];
      p.age += 1 / 60;
      if (p.age >= p.maxAge) {
        this._pulses.splice(i, 1);
        continue;
      }
      const em = emitters.find((e) => e.id === p.emitterId);
      if (!em) continue;
      const frac = p.age / p.maxAge;
      const px = this.toPxX(em.x);
      const py = this.toPxY(em.y ?? 50);
      ctx.save();
      ctx.globalAlpha = (1 - frac) * 0.75;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.4 * (1 - frac * 0.5);
      ctx.beginPath();
      ctx.arc(px, py, 16 + frac * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderTargetPulses(ctx) {
    if (!this._targetPulses.length) return;
    for (let i = this._targetPulses.length - 1; i >= 0; i -= 1) {
      const p = this._targetPulses[i];
      p.age += 1 / 60;
      if (p.age >= p.maxAge) {
        this._targetPulses.splice(i, 1);
        continue;
      }
      const frac = p.age / p.maxAge;
      const px = this.toPxX(p.x);
      const py = this.toPxY(p.y);
      ctx.save();
      ctx.globalAlpha = (1 - frac) * 0.85;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3 * (1 - frac * 0.5);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(px, py, 24 + frac * 110, 0, Math.PI * 2);
      ctx.stroke();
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
    const letters = ['A', 'B', 'C', 'D'];

    for (const em of emitters) {
      const px = this.toPxX(em.x);
      const py = this.toPxY(em.y ?? 50);
      const isPlayer = !em.isDisturbance;
      const letter = isPlayer ? letters[playerIdx] || String(playerIdx + 1) : '!';
      const isSelected = isPlayer && playerIdx === selectedPlayerEmitterIndex;
      if (isPlayer) playerIdx += 1;

      const color = !em.enabled
        ? '#5F8273'
        : WAVE_COLORS[em.waveColor] || (em.isDisturbance ? WAVE_COLORS.red : WAVE_COLORS.cyan);

      ctx.save();
      if (em.isDisturbance) {
        const pulse = 1 + Math.sin(simTime * 4.5) * 0.1;
        ctx.beginPath();
        ctx.arc(px, py, 22 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 59, 92, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Warning triangle badge for disturbance source
        ctx.fillStyle = 'rgba(42, 8, 16, 0.92)';
        ctx.strokeStyle = '#ff3b5c';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(px, py - 15);
        ctx.lineTo(px + 14, py + 11);
        ctx.lineTo(px - 14, py + 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 14px "Orbitron", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', px, py + 2);
        ctx.restore();
        continue;
      }

      if (isSelected) {
        const pulse = 1 + Math.sin(simTime * 5) * 0.08;
        ctx.beginPath();
        ctx.arc(px, py, 23 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(46, 255, 150, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Circular metallic emitter pod
      ctx.fillStyle = 'rgba(8, 18, 34, 0.96)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner glowing core & phase needle
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = em.enabled ? color : '#3A5248';
      ctx.fill();

      const phiRad = degToRad(em.phaseDeg);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(phiRad) * 14, py + Math.sin(phiRad) * 14);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Letter badge (A / B / ...)
      ctx.fillStyle = 'rgba(6, 16, 30, 0.94)';
      ctx.strokeStyle = isSelected ? '#2eff96' : color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px - 16, py - 16, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, px - 16, py - 15.5);

      ctx.fillStyle = 'rgba(234, 247, 255, 0.85)';
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillText(`${em.phaseDeg}° · ${Math.round(em.amplitude * 100)}%`, px, py + 27);
      ctx.restore();
    }
  }
}
