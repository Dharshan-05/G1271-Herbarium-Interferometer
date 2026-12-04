/**
 * Ambient animated botanical laboratory canvas backdrop.
 * Renders subtle interferometric grid lines, translucent bioluminescent botanical fronds,
 * and drifting luminous spore motes while honoring graphics quality and reduced-motion preferences.
 */
export class BotanicalBackdrop {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../core/StateStore.js').StateStore} store
   */
  constructor(canvas, store) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.rafId = null;
    this.spores = [];
    this.fronds = [];
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.onResize = () => this.resize();
  }

  /**
   * Initialize particles, fronds, and start animation loop.
   */
  start() {
    this.resize();
    this.seedEntities();
    window.addEventListener('resize', this.onResize);
    const loop = (timeMs) => {
      this.render(timeMs * 0.001);
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  /**
   * Cleanly tear down event listeners and animation frames.
   */
  stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.onResize);
  }

  resize() {
    const { graphicsQuality } = this.store.get().settings;
    const capDpr = graphicsQuality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = capDpr;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  seedEntities() {
    this.spores = Array.from({ length: 42 }, (_, idx) => ({
      x: ((idx * 173) % 1000) / 1000,
      y: ((idx * 317) % 1000) / 1000,
      radius: 1.1 + (idx % 4) * 0.65,
      speedY: 0.004 + (idx % 5) * 0.0022,
      driftPhase: idx * 0.7,
      hue: idx % 3 === 0 ? '41, 242, 255' : '46, 255, 150',
      alpha: 0.16 + (idx % 4) * 0.09
    }));

    this.fronds = [
      { xRatio: 0.08, yRatio: 0.96, angle: -1.18, length: 240, sway: 0.045 },
      { xRatio: 0.16, yRatio: 0.99, angle: -1.35, length: 185, sway: 0.035 },
      { xRatio: 0.91, yRatio: 0.98, angle: -1.92, length: 230, sway: 0.04 },
      { xRatio: 0.84, yRatio: 1.0, angle: -1.72, length: 170, sway: 0.03 }
    ];
  }

  /**
   * Draw one frame of the atmospheric botanical lab background.
   * @param {number} t Seconds elapsed
   */
  render(t) {
    const ctx = this.ctx;
    if (!ctx) return;
    const { reducedMotion, graphicsQuality } = this.store.get().settings;
    const motionTime = reducedMotion ? 0 : t;

    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle holographic coordinate grid
    ctx.strokeStyle = 'rgba(46, 255, 150, 0.045)';
    ctx.lineWidth = 1;
    const gridSize = 64;
    ctx.beginPath();
    for (let x = 0; x < this.width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Botanical fern silhouettes around outer margins
    if (graphicsQuality !== 'low') {
      for (const frond of this.fronds) {
        this.drawBotanicalFrond(ctx, frond, motionTime);
      }
    }

    // Drifting bioluminescent spores
    const sporeLimit = graphicsQuality === 'low' ? 14 : graphicsQuality === 'balanced' ? 26 : 42;
    for (let i = 0; i < sporeLimit; i += 1) {
      const s = this.spores[i];
      const yNorm = (s.y - motionTime * s.speedY) % 1;
      const yPos = (yNorm < 0 ? yNorm + 1 : yNorm) * this.height;
      const xPos =
        s.x * this.width + Math.sin(motionTime * 0.7 + s.driftPhase) * 18;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.hue}, ${s.alpha})`;
      ctx.arc(xPos, yPos, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBotanicalFrond(ctx, frond, t) {
    const baseX = this.width * frond.xRatio;
    const baseY = this.height * frond.yRatio;
    const sway = Math.sin(t * 0.65 + frond.xRatio * 10) * frond.sway;
    const angle = frond.angle + sway;
    const tipX = baseX + Math.cos(angle) * frond.length;
    const tipY = baseY + Math.sin(angle) * frond.length;

    ctx.save();
    ctx.strokeStyle = 'rgba(46, 255, 150, 0.09)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.quadraticCurveTo(
      (baseX + tipX) * 0.5 + 16,
      (baseY + tipY) * 0.5,
      tipX,
      tipY
    );
    ctx.stroke();

    const leaflets = 9;
    for (let i = 1; i <= leaflets; i += 1) {
      const u = i / (leaflets + 1);
      const sx = baseX + (tipX - baseX) * u;
      const sy = baseY + (tipY - baseY) * u;
      const leafLen = (1 - u * 0.6) * 28;
      for (const side of [-1, 1]) {
        const leafAngle = angle + side * 0.78;
        ctx.beginPath();
        ctx.ellipse(
          sx + Math.cos(leafAngle) * leafLen * 0.5,
          sy + Math.sin(leafAngle) * leafLen * 0.5,
          leafLen * 0.5,
          4.2 * (1 - u * 0.4),
          leafAngle,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(46, 255, 150, 0.045)';
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
