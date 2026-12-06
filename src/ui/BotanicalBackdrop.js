import { GRAPHICS_QUALITY } from '../config/constants.js';

/**
 * Full-screen futuristic botanical laboratory ambient canvas.
 * Renders subtle bioluminescent spores, volumetric cyan/emerald/violet glows,
 * and delicate botanical silhouettes around the laboratory perimeter.
 */
export class BotanicalBackdrop {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext('2d') || null;
    this.store = store;
    this.rafId = null;
    this.spores = [];
    this.width = 1280;
    this.height = 720;
    this.onResize = () => this.resize();
  }

  start() {
    if (!this.canvas || !this.ctx) return;
    this.resize();
    window.addEventListener('resize', this.onResize);
    this._seedSpores();
    const loop = (now) => {
      this._render(now * 0.001);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const { graphicsQuality } = this.store.get().settings;
    const dpr = graphicsQuality === GRAPHICS_QUALITY.LOW ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _seedSpores() {
    this.spores = Array.from({ length: 42 }, (_, idx) => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1.1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      hue: idx % 3 === 0 ? '#2eff96' : idx % 3 === 1 ? '#29f2ff' : '#a855f7'
    }));
  }

  _render(t) {
    const ctx = this.ctx;
    if (!ctx) return;
    const { reducedMotion, graphicsQuality } = this.store.get().settings;
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle laboratory architectural grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(41, 242, 255, 0.035)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();

    if (graphicsQuality === GRAPHICS_QUALITY.LOW) return;

    // Floating bioluminescent spores
    const speedScale = reducedMotion ? 0 : 0.016;
    for (const s of this.spores) {
      s.x += s.vx * speedScale;
      s.y += s.vy * speedScale;
      if (s.y < -10) {
        s.y = this.height + 10;
        s.x = Math.random() * this.width;
      }
      if (s.x < -10) s.x = this.width + 10;
      if (s.x > this.width + 10) s.x = -10;

      const alpha = 0.25 + 0.35 * Math.sin(t * 1.4 + s.phase);
      ctx.save();
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.fillStyle = s.hue;
      ctx.shadowColor = s.hue;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
  }
}
