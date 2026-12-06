import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';

/**
 * Handles keyboard shortcuts and direct 2D spatial canvas pointer/touch interactions
 * for panning the spatial view (WASD), selecting/dragging emitters, adjusting phase/amplitude,
 * Undo (Z), Reset (R), Submit (Enter), Confirm/Select (Space), and Pause (Escape).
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
    window.addEventListener('pointercancel', this.onPointerUp);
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

    const key = e.key.toLowerCase();

    if (key === 'r') {
      e.preventDefault();
      this.opts.onRestart();
      return;
    }

    if (key === 'z') {
      e.preventDefault();
      this.opts.onUndo();
      return;
    }

    // WASD: Move spatial arena view
    const panStep = e.shiftKey ? 4 : 2;
    if (key === 'w') {
      e.preventDefault();
      this.opts.onPanView(0, -panStep);
      return;
    }
    if (key === 's') {
      e.preventDefault();
      this.opts.onPanView(0, panStep);
      return;
    }
    if (key === 'a') {
      e.preventDefault();
      this.opts.onPanView(-panStep, 0);
      return;
    }
    if (key === 'd') {
      e.preventDefault();
      this.opts.onPanView(panStep, 0);
      return;
    }

    const playerEmitters = sim.getPlayerEmitters();
    const numKey = Number(e.key);
    if (numKey >= 1 && numKey <= playerEmitters.length) {
      this.opts.onSelectEmitter(numKey - 1);
      return;
    }

    // Space: Confirm/select (cycles active emitter when not focused on a button)
    if (e.key === ' ') {
      if (document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (playerEmitters.length > 1) {
          const nextIdx = (this.opts.getSelectedIndex() + 1) % playerEmitters.length;
          this.opts.onSelectEmitter(nextIdx);
        } else {
          this.opts.onSubmit();
        }
      }
      return;
    }

    if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault();
      this.opts.onSubmit();
      return;
    }

    const idx = this.opts.getSelectedIndex();
    const emitter = playerEmitters[idx];
    if (!emitter) return;

    const fine = this.opts.getFineStep?.() || false;
    const stepPhase = e.shiftKey ? 15 : fine ? 1 : PHYSICS_DEFAULTS.phaseStepDeg;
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
    window.removeEventListener('pointercancel', this.onPointerUp);
  }
}
