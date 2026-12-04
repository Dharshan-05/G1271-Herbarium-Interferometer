import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';

/**
 * Handles keyboard shortcuts and direct 2D spatial canvas pointer/touch interactions
 * for selecting and dragging unlocked wave emitters across the arena.
 */
export class InputController {
  constructor(opts) {
    this.opts = opts;
    this.draggingEmitterIdx = -1;

    this.onKeyDown = (e) => this.handleKeyDown(e);
    this.onPointerDown = (e) => this.handlePointerDown(e);
    this.onPointerMove = (e) => this.handlePointerMove(e);
    this.onPointerUp = () => this.handlePointerUp();

    window.addEventListener('keydown', this.onKeyDown);
    opts.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  handleKeyDown(e) {
    const sim = this.opts.getSim();
    if (!sim) return;

    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      this.opts.onTogglePause();
      return;
    }

    if (sim.status !== 'running') return;

    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      this.opts.onRestart();
      return;
    }

    const playerEmitters = sim.getPlayerEmitters();
    const numKey = Number(e.key);
    if (numKey >= 1 && numKey <= playerEmitters.length) {
      this.opts.onSelectEmitter(numKey - 1);
      return;
    }

    const idx = this.opts.getSelectedIndex();
    const emitter = playerEmitters[idx];
    if (!emitter) return;

    const stepPhase = e.shiftKey ? 15 : PHYSICS_DEFAULTS.phaseStepDeg;
    const stepAmp = e.shiftKey ? 0.2 : PHYSICS_DEFAULTS.ampStep;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      sim.adjustEmitter(idx, 'phase', normalizeDegrees(emitter.phaseDeg - stepPhase));
      sim.commitGesture();
      this.opts.onSyncControls();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      sim.adjustEmitter(idx, 'phase', normalizeDegrees(emitter.phaseDeg + stepPhase));
      sim.commitGesture();
      this.opts.onSyncControls();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      sim.adjustEmitter(idx, 'amplitude', emitter.amplitude + stepAmp);
      sim.commitGesture();
      this.opts.onSyncControls();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      sim.adjustEmitter(idx, 'amplitude', emitter.amplitude - stepAmp);
      sim.commitGesture();
      this.opts.onSyncControls();
    } else if (e.key === ' ') {
      if (document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        sim.adjustEmitter(idx, 'phase', normalizeDegrees(emitter.phaseDeg + 180));
        sim.commitGesture();
        this.opts.onSyncControls();
      }
    }
  }

  handlePointerDown(e) {
    const sim = this.opts.getSim();
    if (!sim || sim.status !== 'running') return;
    const playerEmitters = sim.getPlayerEmitters();
    const hitIdx = this.opts.renderer.hitTestPlayerEmitter(e.clientX, e.clientY, playerEmitters);
    if (hitIdx >= 0) {
      this.opts.onSelectEmitter(hitIdx);
      if (!playerEmitters[hitIdx].lockPosition) {
        this.draggingEmitterIdx = hitIdx;
      }
    }
  }

  handlePointerMove(e) {
    if (this.draggingEmitterIdx < 0) return;
    const sim = this.opts.getSim();
    if (!sim || sim.status !== 'running') return;
    const pt = this.opts.renderer.clientToDomain(e.clientX, e.clientY);
    sim.adjustEmitter(this.draggingEmitterIdx, 'position', pt.x, pt.y);
    this.opts.onSyncControls();
  }

  handlePointerUp() {
    if (this.draggingEmitterIdx >= 0) {
      this.draggingEmitterIdx = -1;
      this.opts.getSim()?.commitGesture();
    }
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    this.opts.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }
}
