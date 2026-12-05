import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';

/**
 * Reusable animated glass specimen containment chamber controller.
 * Manages animation frames cleanly and honors reduced-motion preferences.
 */
export class SpecimenChamber {
  constructor(canvas, store, { species = 'orchid', state = 'vibrant' } = {}) {
    this.canvas = canvas;
    this.store = store;
    this.species = species;
    this.state = state;
    this.rafId = null;
  }

  setState(nextState) {
    this.state = nextState;
  }

  start() {
    if (!this.canvas || this.rafId !== null) return;
    const ctx = this.canvas.getContext('2d');
    const loop = (ms) => {
      const reduced = this.store.get().settings.reducedMotion;
      drawContainmentVessel(ctx, this.canvas.width, this.canvas.height, {
        species: this.species,
        state: this.state,
        time: reduced ? 0 : ms * 0.001
      });
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
