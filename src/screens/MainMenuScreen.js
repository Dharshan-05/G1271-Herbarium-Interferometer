import { SCREENS } from '../config/constants.js';
import { SpecimenChamber } from '../components/SpecimenChamber.js';
import { iconPlay, iconSettings, iconStar, renderEmblem } from '../ui/Icons.js';

/**
 * Main Menu Screen — Futuristic Botanical Interferometry Laboratory Entry.
 */
export class MainMenuScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.specimenChamber = null;
  }

  mount(root) {
    const { progress } = this.store.get();
    const summary = this.store.getSummary();
    const totalStars = summary.totalStars;
    const clearedCount = summary.completedCount;
    const nextLevel = Math.min(20, Math.max(1, progress.currentLevelId || summary.unlockedLevel || 1));

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div class="gp-brand">
            ${renderEmblem(38)}
            <div class="gp-brand-text">
              <span class="gp-brand-title">G1271</span>
              <span class="gp-brand-sub">Herbarium Interferometer</span>
            </div>
          </div>
          <div class="hud-capsule">
            <span class="mono text-emerald" style="font-size:0.82rem;font-weight:700;">${clearedCount} / 20 CHAMBERS</span>
            <span style="display:inline-flex;align-items:center;gap:4px;" class="mono text-gold">${iconStar(true, 15)} ${totalStars} / 60</span>
          </div>
        </header>

        <div class="menu-hero-grid">
          <section style="display:flex;flex-direction:column;gap:20px;">
            <div style="display:flex;flex-direction:column;gap:10px;">
              <span class="label-meta text-cyan">BOTANICAL WAVE ACOUSTICS LAB</span>
              <h1 class="menu-title">HERBARIUM INTERFEROMETER</h1>
              <p style="color:var(--text-secondary);font-size:1rem;max-width:520px;line-height:1.55;">
                Stabilize delicate botanical specimens inside a 2D spatial wave chamber. Tune emitter phase and amplitude to sculpt destructive interference nodes around each living target.
              </p>
            </div>

            <div class="menu-actions-stack">
              <button type="button" class="btn btn-emerald" id="btn-menu-play" style="padding:13px 24px;font-size:0.9rem;">
                ${iconPlay(16)}
                <span>${clearedCount > 0 ? `CONTINUE · CHAMBER ${String(nextLevel).padStart(2, '0')}` : 'ENTER LABORATORY'}</span>
              </button>
              <button type="button" class="btn btn-metal" id="btn-menu-levels">CHAMBER SELECT (20)</button>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <button type="button" class="btn btn-metal" id="btn-menu-howto">HOW TO PLAY</button>
                <button type="button" class="btn btn-metal" id="btn-menu-achievements">ACHIEVEMENTS</button>
              </div>
              <button type="button" class="btn btn-ghost" id="btn-menu-settings">
                ${iconSettings(15)}
                <span>LABORATORY SETTINGS</span>
              </button>
            </div>
          </section>

          <aside class="arena-metal-frame menu-specimen-showcase">
            <span class="arena-corner-bracket arena-corner-bracket--tl"></span>
            <span class="arena-corner-bracket arena-corner-bracket--tr"></span>
            <span class="arena-corner-bracket arena-corner-bracket--bl"></span>
            <span class="arena-corner-bracket arena-corner-bracket--br"></span>
            <div class="arena-inner-bezel" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:12px;">
              <span class="label-meta text-emerald">SPECIMEN CONTAINMENT UNIT · ACTIVE</span>
              <canvas id="menu-specimen-canvas" style="width:240px;height:180px;" aria-label="Specimen Preview"></canvas>
              <div class="wave-legend-pill">
                <span class="legend-item"><span class="legend-dot legend-dot--cyan"></span>Phase</span>
                <span class="legend-item"><span class="legend-dot legend-dot--violet"></span>Harmonic</span>
                <span class="legend-item"><span class="legend-dot legend-dot--emerald"></span>Equilibrium</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    const canvas = root.querySelector('#menu-specimen-canvas');
    this.specimenChamber = new SpecimenChamber(canvas, {
      name: 'Fern Spore',
      species: 'fern',
      calmThreshold: 0.26,
      regionRms: 0.14,
      isCalm: true,
      isLocked: false,
      holdProgress: 1.6,
      holdRequired: 1.6,
      jitterX: 0,
      jitterY: 0
    });

    const start = performance.now();
    const animate = (now) => {
      this.specimenChamber?.render((now - start) * 0.001);
      this.rafId = requestAnimationFrame(animate);
    };
    this.rafId = requestAnimationFrame(animate);

    root.querySelector('#btn-menu-play')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId: nextLevel });
    });
    root.querySelector('#btn-menu-levels')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });
    root.querySelector('#btn-menu-howto')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.HOW_TO_PLAY);
    });
    root.querySelector('#btn-menu-achievements')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.ACHIEVEMENTS);
    });
    root.querySelector('#btn-menu-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.SETTINGS, { returnTo: SCREENS.MAIN_MENU });
    });
  }

  unmount() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
