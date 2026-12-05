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
  const lockRatio = specimen.getLockRatio();
  const baseColor = specimen.isLocked
    ? '#2EFF96'
    : specimen.inTargetZone && specimen.isCalm
    ? '#29F2FF'
    : spec.petalColor;

  ctx.save();
  // Deep bioluminescent radial aura
  const auraR = 52 + Math.sin(simTime * 3.2) * 3;
  const aura = ctx.createRadialGradient(px, py, 4, px, py, auraR);
  aura.addColorStop(0, specimen.isCalm ? 'rgba(0, 255, 133, 0.42)' : 'rgba(255, 54, 93, 0.34)');
  aura.addColorStop(0.5, specimen.isCalm ? 'rgba(0, 229, 255, 0.16)' : 'rgba(155, 67, 255, 0.14)');
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(px, py, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating holographic calibration ring
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(simTime * 0.35);
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = specimen.isCalm ? 'rgba(0, 229, 255, 0.48)' : 'rgba(255, 77, 109, 0.42)';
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

  // Stylized multi-layered botanical flora crown
  ctx.translate(px, py);
  const leaves = specimen.species === 'lotus' ? 8 : specimen.species === 'orchid' ? 6 : 5;
  for (let i = 0; i < leaves; i += 1) {
    const a = (i / leaves) * Math.PI * 2 + simTime * 0.18;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = baseColor;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -8.5, 20, 0);
    ctx.quadraticCurveTo(10, 8.5, 0, 0);
    ctx.fill();

    // Inner luminous vein
    ctx.strokeStyle = 'rgba(242, 255, 249, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(15, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Inner secondary petals
  for (let i = 0; i < leaves; i += 1) {
    const a = ((i + 0.5) / leaves) * Math.PI * 2 - simTime * 0.12;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = specimen.isCalm ? '#00e5ff' : '#9b43ff';
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -4.5, 11.5, 0);
    ctx.quadraticCurveTo(6, 4.5, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Glowing golden stamen core
  ctx.beginPath();
  ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE47A';
  ctx.shadowColor = '#F5C451';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.restore();
}
