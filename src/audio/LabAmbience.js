/**
 * Procedural ambient botanical laboratory soundscape using warm harmonic sine/triangle
 * drones and slow resonant lowpass modulation.
 */
export class LabAmbience {
  /**
   * @param {import('./AudioEngine.js').AudioEngine} audioEngine
   * @param {import('../core/EventBus.js').EventBus} eventBus
   */
  constructor(audioEngine, eventBus) {
    this.audio = audioEngine;
    this.eventBus = eventBus;
    this.started = false;
    this.nodes = [];
    this._unsubUnlock = this.eventBus.on('audio:unlocked', () => this.start());
  }

  start() {
    if (this.started || !this.audio.ctx || !this.audio.musicGain) return;
    this.started = true;
    const ctx = this.audio.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;
    filter.connect(this.audio.musicGain);

    // Slow breathing LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Soft A-minor / suspended botanical harmonic triad (A2, E3, B3, D4)
    const freqs = [110, 164.81, 246.94, 293.66];
    const gains = [0.22, 0.14, 0.08, 0.05];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = gains[idx];
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.nodes.push(osc, g);
    });

    this.nodes.push(lfo, lfoGain, filter);
  }

  destroy() {
    this._unsubUnlock();
    for (const node of this.nodes) {
      if (typeof node.stop === 'function') {
        try {
          node.stop();
        } catch {
          // Ignore already stopped oscillator
        }
      }
      node.disconnect?.();
    }
    this.nodes = [];
  }
}
