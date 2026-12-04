/**
 * Procedural Web Audio synthesizer for all gameplay and UI sound effects:
 * - Wave activation sweep
 * - Phase/amplitude adjustment tick
 * - Destructive cancellation resonance chime
 * - Payload centering lock chime
 * - UI button interaction click
 * - Chamber victory arpeggio
 * - Chamber failure diagnostic tone
 */
export class SoundEffects {
  /**
   * @param {import('./AudioEngine.js').AudioEngine} audioEngine
   * @param {import('../core/EventBus.js').EventBus} eventBus
   */
  constructor(audioEngine, eventBus) {
    this.audio = audioEngine;
    this.eventBus = eventBus;
    this._lastTickTime = 0;

    this.unsubs = [
      eventBus.on('ui:click', () => this.playClick()),
      eventBus.on('sim:started', () => this.playWaveActivation()),
      eventBus.on('sim:emitterAdjusted', ({ param }) => this.playAdjustment(param)),
      eventBus.on('sim:cancellationAchieved', () => this.playCancellationChime()),
      eventBus.on('sim:payloadLocked', () => this.playPayloadLock()),
      eventBus.on('sim:won', () => this.playVictory()),
      eventBus.on('sim:lost', () => this.playFailure())
    ];
  }

  _playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.12, gain = 0.18, delay = 0 }) {
    const ctx = this.audio.ctx;
    if (!ctx || !this.audio.sfxGain || ctx.state !== 'running') return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(this.audio.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playClick() {
    this._playTone({ freq: 720, endFreq: 520, type: 'triangle', duration: 0.055, gain: 0.1 });
  }

  playWaveActivation() {
    this._playTone({ freq: 220, endFreq: 440, type: 'sine', duration: 0.28, gain: 0.14 });
    this._playTone({ freq: 330, endFreq: 660, type: 'triangle', duration: 0.24, gain: 0.08, delay: 0.05 });
  }

  playAdjustment(param) {
    const now = performance.now();
    if (now - this._lastTickTime < 45) return;
    this._lastTickTime = now;
    const freq = param === 'phase' ? 620 : param === 'amplitude' ? 500 : 420;
    this._playTone({ freq, type: 'sine', duration: 0.04, gain: 0.065 });
  }

  playCancellationChime() {
    this._playTone({ freq: 523.25, type: 'sine', duration: 0.22, gain: 0.13 });
    this._playTone({ freq: 783.99, type: 'sine', duration: 0.28, gain: 0.11, delay: 0.07 });
  }

  playPayloadLock() {
    this._playTone({ freq: 659.25, type: 'triangle', duration: 0.25, gain: 0.15 });
    this._playTone({ freq: 987.77, type: 'sine', duration: 0.32, gain: 0.12, delay: 0.08 });
  }

  playVictory() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.32, gain: 0.16, delay: idx * 0.09 });
    });
  }

  playFailure() {
    this._playTone({ freq: 293.66, endFreq: 196, type: 'sawtooth', duration: 0.28, gain: 0.11 });
    this._playTone({ freq: 220, endFreq: 130, type: 'triangle', duration: 0.36, gain: 0.12, delay: 0.14 });
  }

  destroy() {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
