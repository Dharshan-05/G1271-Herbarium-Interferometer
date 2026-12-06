/**
 * Procedural botanical specimen and glass containment cylinder renderer.
 * Draws glowing glass terrarium pedestals for Main Menu, Chamber Intro,
 * Victory, Failure, Achievements, and Objective previews, plus top-down
 * arena flora sprites inside the 2D wave simulation.
 */

export const SPECIMEN_SPECIES = Object.freeze({
  fern: { name: 'Fern Spore', petalColor: '#2EFF96', accentColor: '#29F2FF' },
  orchid: { name: 'Luminous Orchid', petalColor: '#A855F7', accentColor: '#38BDF8' },
  moss: { name: 'Resonance Moss', petalColor: '#34D399', accentColor: '#29F2FF' },
  lotus: { name: 'Crystal Lotus', petalColor: '#38BDF8', accentColor: '#C084FC' },
  seed: { name: 'Bioluminescent Seed', petalColor: '#F5C451', accentColor: '#2EFF96' },
  quantum: { name: 'Quantum Bloom', petalColor: '#E879F9', accentColor: '#29F2FF' }
});

/**
 * Draw a glowing cylindrical glass containment vessel housing a botanical specimen.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w Canvas width
 * @param {number} h Canvas height
 * @param {{ species?: string, state?: 'vibrant'|'stabilized'|'wilted', time?: number }} opts
 */
export function drawContainmentVessel(ctx, w, h, opts = {}) {
  const speciesKey = opts.species || 'orchid';
  const state = opts.state || 'vibrant';
  const t = opts.time ?? 0;
  const spec = SPECIMEN_SPECIES[speciesKey] || SPECIMEN_SPECIES.orchid;

  const isWilted = state === 'wilted';
  const isStabilized = state === 'stabilized';

  const glowMain = isWilted ? '#FF5C77' : isStabilized ? '#2EFF96' : spec.petalColor;
  const glowRim = isWilted ? '#F97316' : isStabilized ? '#29F2FF' : spec.accentColor;

  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cylW = Math.min(w * 0.62, h * 0.56);
  const cylH = h * 0.72;
  const cylTop = h * 0.1;
  const cylBot = cylTop + cylH;

  // Ambient chamber backlight
  const bgGlow = ctx.createRadialGradient(cx, cylTop + cylH * 0.45, 10, cx, cylTop + cylH * 0.5, cylW * 1.15);
  bgGlow.addColorStop(0, isWilted ? 'rgba(255, 92, 119, 0.24)' : 'rgba(46, 255, 150, 0.22)');
  bgGlow.addColorStop(0.55, isWilted ? 'rgba(120, 24, 38, 0.14)' : 'rgba(41, 242, 255, 0.10)');
  bgGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, w, h);

  // Cylinder glass body
  const left = cx - cylW * 0.5;
  const right = cx + cylW * 0.5;
  const glassGrad = ctx.createLinearGradient(left, cylTop, right, cylTop);
  glassGrad.addColorStop(0, 'rgba(41, 242, 255, 0.14)');
  glassGrad.addColorStop(0.22, 'rgba(8, 28, 22, 0.45)');
  glassGrad.addColorStop(0.5, 'rgba(6, 18, 14, 0.35)');
  glassGrad.addColorStop(0.84, 'rgba(46, 255, 150, 0.12)');
  glassGrad.addColorStop(1, 'rgba(41, 242, 255, 0.22)');

  ctx.save();
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.roundRect(left, cylTop, cylW, cylH, 16);
  ctx.fill();

  // Glass rim highlights
  ctx.strokeStyle = isWilted ? 'rgba(255, 92, 119, 0.55)' : 'rgba(41, 242, 255, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top metallic cap
  ctx.fillStyle = '#0B211A';
  ctx.strokeStyle = glowRim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cylTop + 4, cylW * 0.52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Metallic glowing pedestal base
  const pedGrad = ctx.createLinearGradient(left - 12, cylBot - 6, right + 12, cylBot + 22);
  pedGrad.addColorStop(0, '#071510');
  pedGrad.addColorStop(0.5, '#193D30');
  pedGrad.addColorStop(1, '#071510');
  ctx.fillStyle = pedGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cylBot + 8, cylW * 0.58, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = glowMain;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner moss/soil mound on pedestal
  ctx.fillStyle = isWilted ? 'rgba(80, 26, 34, 0.8)' : 'rgba(18, 68, 46, 0.85)';
  ctx.beginPath();
  ctx.ellipse(cx, cylBot - 2, cylW * 0.34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Botanical stem & leaves
  const sway = isWilted ? 0.14 : Math.sin(t * 1.4) * 0.035;
  const stemBaseY = cylBot - 4;
  const stemTopY = cylTop + cylH * (isWilted ? 0.48 : 0.32);
  const topX = cx + (isWilted ? 16 : Math.sin(t * 1.2) * 4);

  ctx.strokeStyle = isWilted ? '#A14957' : '#2EFF96';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, stemBaseY);
  ctx.quadraticCurveTo(cx - 8 + sway * 30, (stemBaseY + stemTopY) * 0.5, topX, stemTopY);
  ctx.stroke();

  // Basal botanical leaves
  const leafCount = 4;
  for (let i = 0; i < leafCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const heightFrac = 0.25 + Math.floor(i / 2) * 0.24;
    const lx = cx + side * 4;
    const ly = stemBaseY - (stemBaseY - stemTopY) * heightFrac;
    const angle = side * (isWilted ? 0.95 : 0.65) + sway;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.fillStyle = isWilted ? 'rgba(190, 74, 92, 0.55)' : 'rgba(46, 255, 150, 0.42)';
    ctx.strokeStyle = isWilted ? '#FF5C77' : '#2EFF96';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 16, -12, side * 32, -2);
    ctx.quadraticCurveTo(side * 16, 10, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Glowing blossom / crown
  const petals = speciesKey === 'lotus' ? 7 : speciesKey === 'quantum' ? 6 : 5;
  const petalLen = cylW * (isWilted ? 0.19 : 0.24);
  ctx.save();
  ctx.translate(topX, stemTopY);
  if (isWilted) ctx.rotate(0.42);
  ctx.shadowColor = glowMain;
  ctx.shadowBlur = 16;

  for (let p = 0; p < petals; p += 1) {
    const a = (p / petals) * Math.PI * 2 - Math.PI * 0.5 + Math.sin(t * 0.8) * 0.04;
    ctx.save();
    ctx.rotate(a);
    const pGrad = ctx.createLinearGradient(0, 0, petalLen, 0);
    pGrad.addColorStop(0, glowRim);
    pGrad.addColorStop(1, glowMain);
    ctx.fillStyle = pGrad;
    ctx.globalAlpha = isWilted ? 0.62 : 0.86;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(petalLen * 0.55, -petalLen * 0.42, petalLen, 0);
    ctx.quadraticCurveTo(petalLen * 0.55, petalLen * 0.42, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = isWilted ? '#FF9E64' : '#FFF7C2';
  ctx.fill();
  ctx.restore();

  // Vertical glass specular streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(left + cylW * 0.12, cylTop + 14, 5, cylH - 28);

  // Floating bioluminescent spores inside cylinder
  for (let s = 0; s < 8; s += 1) {
    const sy = cylTop + 26 + (((s * 43 + t * (isWilted ? 4 : 18)) % (cylH - 44)));
    const sx = cx + Math.sin(t * 1.1 + s * 1.7) * (cylW * 0.28);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = s % 2 === 0 ? glowMain : glowRim;
    ctx.globalAlpha = 0.7;
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw prominent holographic botanical specimen centerpiece inside the 2D arena.
 */
export function drawArenaSpecimen(ctx, px, py, specimen, simTime) {
  const spec = SPECIMEN_SPECIES[specimen.species] || SPECIMEN_SPECIES.fern;
  const lockRatio = typeof specimen.getLockRatio === 'function' ? specimen.getLockRatio() : 0;
  const healthState =
    typeof specimen.getHealthState === 'function'
      ? specimen.getHealthState()
      : specimen.isLocked
      ? 'stable'
      : specimen.isCalm
      ? 'stabilizing'
      : 'unstable';

  const stateColors = {
    critical: { main: '#ff3b5c', accent: '#fbbf24', aura0: 'rgba(255, 59, 92, 0.44)', aura1: 'rgba(251, 191, 36, 0.16)' },
    unstable: { main: '#fbbf24', accent: '#a855f7', aura0: 'rgba(251, 191, 36, 0.34)', aura1: 'rgba(168, 85, 247, 0.14)' },
    recovering: { main: '#38bdf8', accent: '#2eff96', aura0: 'rgba(56, 189, 248, 0.36)', aura1: 'rgba(46, 255, 150, 0.16)' },
    stabilizing: { main: '#29f2ff', accent: '#2eff96', aura0: 'rgba(46, 255, 150, 0.44)', aura1: 'rgba(41, 242, 255, 0.18)' },
    stable: { main: '#2eff96', accent: '#a7f3d0', aura0: 'rgba(46, 255, 150, 0.56)', aura1: 'rgba(41, 242, 255, 0.24)' }
  };
  const palette = stateColors[healthState] || stateColors.unstable;
  const baseColor = healthState === 'stable' || healthState === 'stabilizing' ? palette.main : spec.petalColor;

  ctx.save();
  // Deep bioluminescent radial aura
  const auraR = (healthState === 'stable' ? 58 : 52) + Math.sin(simTime * 3.2) * 3;
  const aura = ctx.createRadialGradient(px, py, 4, px, py, auraR);
  aura.addColorStop(0, palette.aura0);
  aura.addColorStop(0.5, palette.aura1);
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(px, py, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating holographic calibration ring
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(simTime * (healthState === 'critical' ? 0.9 : 0.35));
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = palette.main;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // Stabilization lock progress ring
  ctx.beginPath();
  ctx.arc(px, py, 27, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(158, 192, 177, 0.24)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  if (lockRatio > 0) {
    ctx.beginPath();
    ctx.arc(px, py, 27, -Math.PI * 0.5, -Math.PI * 0.5 + lockRatio * Math.PI * 2);
    ctx.strokeStyle = '#00ff85';
    ctx.lineWidth = 3.6;
    ctx.shadowColor = '#00ff85';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Detailed layered botanical fern fronds (7 fronds with feathered pinnae)
  ctx.translate(px, py);
  const frondCount = specimen.species === 'lotus' ? 8 : specimen.species === 'orchid' ? 6 : 7;
  const frondLen = 28;
  const swayBase = Math.sin(simTime * 1.9) * 0.045;

  for (let f = 0; f < frondCount; f += 1) {
    const baseAngle = -Math.PI * 0.5 + ((f / (frondCount - 1)) - 0.5) * Math.PI * 1.15;
    const angle = baseAngle + swayBase * (f % 2 === 0 ? 1 : -1);
    const lenScale = 0.78 + 0.22 * Math.cos(((f / (frondCount - 1)) - 0.5) * Math.PI);
    const L = frondLen * lenScale;

    ctx.save();
    ctx.rotate(angle);

    // Frond stem (rachis)
    ctx.strokeStyle = specimen.isCalm ? '#a7f3d0' : baseColor;
    ctx.lineWidth = 1.4;
    ctx.shadowColor = baseColor;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(L * 0.45, -2.5, L, 0);
    ctx.stroke();

    // Feathered fern leaflets (pinnae) along both sides of the rachis
    const pairs = 6;
    for (let p = 1; p <= pairs; p += 1) {
      const tFrac = p / (pairs + 1);
      const lx = L * tFrac;
      const ly = -Math.sin(tFrac * Math.PI) * 1.2;
      const pinnaLen = (1 - tFrac * 0.68) * 7.8;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * 0.72);
        const leafGrad = ctx.createLinearGradient(0, 0, pinnaLen, 0);
        leafGrad.addColorStop(0, specimen.isCalm ? '#2eff96' : baseColor);
        leafGrad.addColorStop(1, specimen.isCalm ? '#29f2ff' : spec.accentColor);
        ctx.fillStyle = leafGrad;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(pinnaLen * 0.5, -2.1, pinnaLen, 0);
        ctx.quadraticCurveTo(pinnaLen * 0.5, 2.1, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Rising emerald energy spores around the fern
  ctx.shadowBlur = 0;
  for (let s = 0; s < 7; s += 1) {
    const phase = (simTime * 0.9 + s * 0.41) % 1;
    const sx = Math.sin(simTime * 1.6 + s * 2.1) * 18;
    const sy = 16 - phase * 42;
    ctx.globalAlpha = (1 - phase) * 0.85;
    ctx.fillStyle = s % 2 === 0 ? '#2eff96' : '#29f2ff';
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing bioluminescent core node at fern base
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(0, 3, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = specimen.isCalm ? '#a7f3d0' : '#2eff96';
  ctx.shadowColor = '#2eff96';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();
}
