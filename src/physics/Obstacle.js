/**
 * 2D Botanical glass baffle or crystal shutter inside the spatial wave arena.
 * Casts wave-attenuation shadows behind it and can optionally oscillate or block specimens.
 */
export class Obstacle {
  constructor(config) {
    this.id = config.id || 'baffle';
    this.baseX = config.x ?? 50;
    this.baseY = config.y ?? 50;
    this.width = config.width ?? 6;
    this.height = config.height ?? 22;
    this.attenuation = config.attenuation ?? 0.55;
    this.oscillateAxis = config.oscillateAxis || 'y';
    this.oscillateAmp = config.oscillateAmp ?? 0;
    this.oscillateSpeed = config.oscillateSpeed ?? 1.2;
    this.oscillatePhase = config.oscillatePhase ?? 0;
    this.pulseAttenuation = Boolean(config.pulseAttenuation);
    this.blocksPayload = Boolean(config.blocksPayload);
  }

  getX(time) {
    if (!this.oscillateAmp || this.oscillateAxis !== 'x') return this.baseX;
    return this.baseX + this.oscillateAmp * Math.sin(this.oscillateSpeed * time + this.oscillatePhase);
  }

  getY(time) {
    if (!this.oscillateAmp || this.oscillateAxis !== 'y') return this.baseY;
    return this.baseY + this.oscillateAmp * Math.sin(this.oscillateSpeed * time + this.oscillatePhase);
  }

  getAttenuation(time) {
    if (!this.pulseAttenuation) return this.attenuation;
    const wave = 0.5 + 0.5 * Math.sin(this.oscillateSpeed * time + this.oscillatePhase);
    return this.attenuation * (0.35 + 0.65 * wave);
  }
}
