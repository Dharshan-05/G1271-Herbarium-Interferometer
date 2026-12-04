/**
 * Core Web Audio synthesizer manager handling autoplay-safe AudioContext unlocking,
 * independent Master/Music/SFX gain routing, and mute state synchronization.
 */
export class AudioEngine {
  /**
   * @param {import('../core/StateStore.js').StateStore} store
   * @param {import('../core/EventBus.js').EventBus} eventBus
   */
  constructor(store, eventBus) {
    this.store = store;
    this.eventBus = eventBus;
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.unlocked = false;

    this._onFirstGesture = () => this.unlock();
    window.addEventListener('pointerdown', this._onFirstGesture, { passive: true });
    window.addEventListener('keydown', this._onFirstGesture, { passive: true });

    this._unsubSettings = this.eventBus.on('settings:changed', () => this.applyVolumes());
  }

  /**
   * Initialize and resume AudioContext safely after user interaction.
   */
  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this.eventBus.emit('audio:unlocked');
    }
    return true;
  }

  /**
   * Apply current volume sliders and mute setting smoothly without zipper noise.
   */
  applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const { masterVolume, musicVolume, sfxVolume, muted } = this.store.get().settings;
    const now = this.ctx.currentTime;
    const masterTarget = muted ? 0 : Math.max(0, Math.min(1, masterVolume));
    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.03);
    this.musicGain.gain.setTargetAtTime(Math.max(0, Math.min(1, musicVolume)) * 0.35, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, sfxVolume)) * 0.7, now, 0.03);
  }

  destroy() {
    window.removeEventListener('pointerdown', this._onFirstGesture);
    window.removeEventListener('keydown', this._onFirstGesture);
    this._unsubSettings();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
  }
}
