import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { EntityRenderer } from './EntityRenderer.js';
import { WaveFieldRenderer } from './WaveFieldRenderer.js';

/**
 * Coordinates the interferometer chamber canvas sizing, high-DPI scaling,
 * wave field rendering, entity rendering, particle overlay, and direct canvas pointer hit-testing.
 */
export class ChamberRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../core/StateStore.js').StateStore} store
   * @param {import('../fx/ParticleSystem.js').ParticleSystem} [particles]
   */
  constructor(canvas, store, particles = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.particles = particles;
    this.waveRenderer = new WaveFieldRenderer();
    this.entityRenderer = new EntityRenderer();
    this.width = 800;
    this.height = 400;
    this.dpr = 1;
    this.viewport = { x: 32, y: 24, w: 736, h: 352, midY: 200, ampScale: 60 };
  }

  /**
   * Resize canvas to match CSS layout dimensions with graphics-quality DPI cap.
   */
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

    const padX = Math.max(24, Math.min(44, this.width * 0.045));
    const padY = 30;
    const w = Math.max(120, this.width - padX * 2);
    const h = Math.max(120, this.height - padY * 2);
    this.viewport = {
      x: padX,
      y: padY,
      w,
      h,
      midY: padY + h * 0.5,
      ampScale: Math.max(28, Math.min(68, h * 0.19))
    };
  }

  /**
   * Convert client pointer X coordinate to chamber domain [0..100].
   * @param {number} clientX
   * @returns {number}
   */
  clientXToDomain(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const u = (localX - this.viewport.x) / this.viewport.w;
    return Math.max(0, Math.min(PHYSICS_DEFAULTS.domainLength, u * PHYSICS_DEFAULTS.domainLength));
  }

  /**
   * Hit-test player emitters on canvas tap/click.
   * @param {number} clientX
   * @param {number} clientY
   * @param {Array<object>} playerEmitters
   * @returns {number} Player emitter index or -1
   */
  hitTestPlayerEmitter(clientX, clientY, playerEmitters) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const py = this.viewport.y + this.viewport.h - 28;

    for (let i = 0; i < playerEmitters.length; i += 1) {
      const px = this.entityRenderer.toPxX(playerEmitters[i].x, this.viewport);
      const dist = Math.hypot(lx - px, ly - py);
      if (dist <= 26) return i;
    }
    return -1;
  }

  /**
   * Render full chamber frame.
   * @param {import('../physics/SimulationEngine.js').SimulationEngine} sim
   * @param {number} selectedPlayerEmitterIndex
   */
  render(sim, selectedPlayerEmitterIndex = 0) {
    const ctx = this.ctx;
    if (!ctx) return;

    const { graphicsQuality } = this.store.get().settings;
    const highQuality = graphicsQuality !== 'low';

    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle emerald basin gradient
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      20,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.65
    );
    bgGrad.addColorStop(0, 'rgba(13, 46, 34, 0.34)');
    bgGrad.addColorStop(1, 'rgba(2, 7, 5, 0.12)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Coordinate tick marks along top optical ruler
    ctx.save();
    ctx.strokeStyle = 'rgba(124, 214, 174, 0.16)';
    ctx.fillStyle = 'rgba(158, 192, 177, 0.45)';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let d = 0; d <= 100; d += 10) {
      const tx = this.viewport.x + (d / 100) * this.viewport.w;
      ctx.beginPath();
      ctx.moveTo(tx, this.viewport.y);
      ctx.lineTo(tx, this.viewport.y + 6);
      ctx.stroke();
      if (d % 20 === 0) {
        ctx.fillText(`${d}`, tx, this.viewport.y - 6);
      }
    }
    ctx.restore();

    this.waveRenderer.render(ctx, this.viewport, sim, { showComponents: true, highQuality });
    this.entityRenderer.render(ctx, this.viewport, sim, selectedPlayerEmitterIndex);

    if (this.particles && highQuality) {
      this.particles.render(ctx, this.viewport);
    }
  }
}
