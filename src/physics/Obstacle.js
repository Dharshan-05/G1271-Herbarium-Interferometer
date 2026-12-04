/**
 * Botanical glass baffle or oscillating optical shutter inside the interferometer chamber.
 * Attenuates waves passing across its coordinate and can optionally repel drifting payloads.
 */
export class Obstacle {
  /**
   * @param {object} config
   */
  constructor(config) {
    this.id = config.id || 'baffle';
    this.baseX = config.x ?? 50;
    this.width = config.width ?? 4;
    this.attenuation = config.attenuation ?? 0.5;
    this.oscillateAmp = config.oscillateAmp ?? 0;
    this.oscillateSpeed = config.oscillateSpeed ?? 1.2;
    this.oscillatePhase = config.oscillatePhase ?? 0;
    this.pulseAttenuation = Boolean(config.pulseAttenuation);
    this.blocksPayload = Boolean(config.blocksPayload);
  }

  /**
   * Get instantaneous obstacle center coordinate at simulation time t.
   * @param {number} time
   * @returns {number}
   */
  getX(time) {
    if (!this.oscillateAmp) return this.baseX;
    return this.baseX + this.oscillateAmp * Math.sin(this.oscillateSpeed * time + this.oscillatePhase);
  }

  /**
   * Get instantaneous wave attenuation factor in [0, 1].
   * @param {number} time
   * @returns {number}
   */
  getAttenuation(time) {
    if (!this.pulseAttenuation) return this.attenuation;
    const wave = 0.5 + 0.5 * Math.sin(this.oscillateSpeed * time + this.oscillatePhase);
    return this.attenuation * (0.35 + 0.65 * wave);
  }
}
