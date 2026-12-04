import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { computeRmsAmplitude, evaluateEmitterWave, evaluateTotalWave } from '../physics/WaveMath.js';

/**
 * Renders the optical coordinate grid, RMS interference energy ribbon,
 * individual component waves, and glowing resultant wave curve.
 */
export class WaveFieldRenderer {
  /**
   * Draw interferometer wave field layers onto the chamber canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} viewport { x, y, w, h, midY, ampScale }
   * @param {import('../physics/SimulationEngine.js').SimulationEngine} sim
   * @param {object} options { showComponents?: boolean, highQuality?: boolean }
   */
  render(ctx, viewport, sim, options = {}) {
    const { x: left, w, midY, ampScale } = viewport;
    const steps = options.highQuality === false ? 110 : 180;
    const domain = PHYSICS_DEFAULTS.domainLength;

    // 1. Subtle horizontal calibration grid
    ctx.save();
    ctx.strokeStyle = 'rgba(124, 214, 174, 0.09)';
    ctx.lineWidth = 1;
    for (const offset of [-2, -1, 0, 1, 2]) {
      const gy = midY + offset * (ampScale * 0.65);
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(left + w, gy);
      ctx.stroke();
    }

    // Center optical axis emphasis
    ctx.strokeStyle = 'rgba(41, 242, 255, 0.24)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(left, midY);
    ctx.lineTo(left + w, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Interference energy glow band along axis (shows calm nodes vs hot antinodes)
    if (options.highQuality !== false) {
      const bandSteps = 64;
      const segW = w / bandSteps;
      for (let i = 0; i < bandSteps; i += 1) {
        const domainX = ((i + 0.5) / bandSteps) * domain;
        const rms = computeRmsAmplitude(sim.emitters, domainX, sim.simTime, sim.obstacles);
        const normEnergy = Math.min(1, rms / 1.4);
        const px = left + i * segW;
        if (normEnergy < 0.2) {
          ctx.fillStyle = `rgba(46, 255, 150, ${0.12 * (1 - normEnergy / 0.2)})`;
        } else {
          ctx.fillStyle = `rgba(255, 92, 119, ${0.14 * normEnergy})`;
        }
        ctx.fillRect(px, midY - 12, segW + 1, 24);
      }
    }

    // 3. Individual component waves (disturbances in amber-coral, player emitters in cyan)
    if (options.showComponents !== false) {
      for (const emitter of sim.emitters) {
        if (!emitter.enabled || emitter.amplitude <= 0) continue;
        ctx.beginPath();
        ctx.lineWidth = emitter.isDisturbance ? 1.35 : 1.45;
        ctx.strokeStyle = emitter.isDisturbance
          ? 'rgba(245, 196, 81, 0.42)'
          : 'rgba(41, 242, 255, 0.46)';

        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          const domainX = u * domain;
          const px = left + u * w;
          const yVal = evaluateEmitterWave(emitter, domainX, sim.simTime, sim.obstacles);
          const py = midY - yVal * ampScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    // 4. Resultant superposed interference wave
    ctx.beginPath();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#2EFF96';
    if (options.highQuality !== false) {
      ctx.shadowColor = 'rgba(46, 255, 150, 0.65)';
      ctx.shadowBlur = 10;
    }

    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const domainX = u * domain;
      const px = left + u * w;
      const yTotal = evaluateTotalWave(sim.emitters, domainX, sim.simTime, sim.obstacles);
      const py = midY - yTotal * ampScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
}
