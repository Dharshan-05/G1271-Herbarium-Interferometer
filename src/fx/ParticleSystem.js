import { PHYSICS_DEFAULTS } from '../config/constants.js';

/**
 * Bounded particle effects pool for destructive interference motes,
 * specimen lock rings, and chamber stabilization bursts.
 */
export class ParticleSystem {
  constructor(eventBus, store) {
    this.eventBus = eventBus;
    this.store = store;
    this.particles = [];
    this.maxParticles = 140;

    this.unsubs = [
      eventBus.on('sim:payloadLocked', ({ payload }) => {
        if (payload) this.emitBurst(payload.targetX, 0, '#2EFF96', 20, payload.targetY ?? 50);
      }),
      eventBus.on('sim:won', () => {
        this.emitBurst(50, 0, '#29F2FF', 34, 50);
      }),
      eventBus.on('sim:started', () => {
        this.particles.length = 0;
      })
    ];
  }

  /**
   * Spawn a radial particle burst at chamber coordinate domainX.
   */
  emitBurst(domainX, offsetY = 0, color = '#2EFF96', count = 16, domainY = 50) {
    if (this.store.get().settings.reducedMotion) return;
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 22 + Math.random() * 68;
      this.particles.push({
        domainX,
        domainY,
        pxOffsetX: 0,
        pxOffsetY: offsetY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        radius: 1.5 + Math.random() * 2.2,
        color
      });
    }
  }

  /**
   * Update active particles and emit gentle ambient motes near calming payloads.
   */
  update(dt, sim) {
    if (this.store.get().settings.reducedMotion) {
      this.particles.length = 0;
      return;
    }

    for (const p of sim.payloads) {
      if (p.inTargetZone && p.isCalm && Math.random() < 0.25 && this.particles.length < this.maxParticles) {
        this.particles.push({
          domainX: p.x,
          domainY: p.y ?? 50,
          pxOffsetX: (Math.random() - 0.5) * 20,
          pxOffsetY: (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 14,
          vy: -14 - Math.random() * 20,
          life: 0,
          maxLife: 0.7,
          radius: 1.4,
          color: '#29F2FF'
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.pxOffsetX += pt.vx * dt;
      pt.pxOffsetY += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
    }
  }

  /**
   * Render particles onto chamber canvas.
   */
  render(ctx, viewport) {
    if (this.particles.length === 0) return;
    ctx.save();
    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      const basePxX = viewport.x + (pt.domainX / PHYSICS_DEFAULTS.domainLength) * viewport.w;
      const x = basePxX + pt.pxOffsetX;
      const y = viewport.midY + pt.pxOffsetY;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(x, y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Render particles onto 2D spatial arena canvas.
   */
  renderSpatial(ctx, viewport) {
    if (this.particles.length === 0) return;
    ctx.save();
    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      const basePxX = viewport.x + (pt.domainX / PHYSICS_DEFAULTS.domainLength) * viewport.w;
      const basePxY = viewport.y + ((pt.domainY ?? 50) / 100) * viewport.h;
      const x = basePxX + pt.pxOffsetX;
      const y = basePxY + pt.pxOffsetY;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(x, y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  destroy() {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
