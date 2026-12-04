import { GAME_META, SCREENS } from '../config/constants.js';
import { drawContainmentVessel } from '../render/BotanicalSpecimenRenderer.js';
import { iconSound, iconTrophy, renderEmblem } from '../ui/Icons.js';

/**
 * Main Menu screen matching Reference 1:
 * Top laboratory emblem + utility icon bar, left stacked metallic controls with
 * luminous Play/Continue CTA, and right glowing glass botanical containment cylinder.
 */
export class MainMenuScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.rafId = null;
    this.vesselCanvas = null;
  }

  mount(root) {
    const summary = this.store.getSummary();
    const continueLevel = Math.min(summary.unlockedLevel, GAME_META.totalLevels);
    const hasProgress = summary.completedCount > 0 || summary.unlockedLevel > 1;
    const { muted } = this.store.get().settings;

    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            ${renderEmblem(38)}
            <span class="badge badge-amber font-mono">${GAME_META.id}</span>
            <span class="muted-copy" style="font-size:0.82rem;">Botanical Wave Containment Lab</span>
          </div>
          <div class="utility-icon-bar">
            <button id="btn-top-sound" class="btn btn-icon" type="button" aria-label="Toggle mute" title="Audio Mute">${iconSound(muted)}</button>
            <button id="btn-top-ach" class="btn btn-icon" type="button" aria-label="Achievements" title="Achievements">${iconTrophy(18)}</button>
            <button id="btn-top-settings" class="btn btn-sm" type="button">Settings</button>
          </div>
        </header>

        <div class="menu-layout">
          <section class="panel-glass menu-hero-panel bracketed" aria-label="Main Menu">
            <div>
              <h1 class="lab-title">${GAME_META.title}</h1>
              <p class="section-heading" style="margin-top:0.35rem;color:var(--accent-cyan);">
                SCIENCE · STRATEGY · PRECISION
              </p>
            </div>

            <p class="muted-copy">
              Manipulate spatial wave emitters, phase offsets, and amplitudes to cancel unwanted
              2D ripples and stabilize rare botanical specimens.
            </p>

            <div class="menu-stack-buttons">
              <button id="btn-play" class="btn btn-primary" type="button">
                ▶ PLAY CHAMBER 01
              </button>
              ${
                hasProgress
                  ? `<button id="btn-continue" class="btn btn-cyan" type="button">
                      CONTINUE · CHAMBER ${String(continueLevel).padStart(2, '0')}
                    </button>`
                  : `<button id="btn-continue" class="btn btn-cyan" type="button" disabled title="Complete Chamber 01 to unlock progression">
                      CONTINUE · NO SAVED RUN
                    </button>`
              }
              <button id="btn-levels" class="btn" type="button">LEVEL SELECT</button>
              <button id="btn-settings" class="btn" type="button">SETTINGS</button>
              <button id="btn-achievements" class="btn" type="button">ACHIEVEMENTS</button>
              <button id="btn-how-to-play" class="btn" type="button">HOW TO PLAY</button>
              <button id="btn-quit" class="btn btn-danger" type="button">QUIT</button>
            </div>

            <div class="menu-summary-strip" aria-label="Progression Summary">
              <div class="summary-stat">
                <span class="telemetry-label">Chambers</span>
                <span class="telemetry-value">${summary.completedCount} / ${GAME_META.totalLevels}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Stars</span>
                <span class="telemetry-value">${summary.totalStars} / ${summary.maxStars}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Score</span>
                <span class="telemetry-value">${summary.totalScore.toLocaleString()}</span>
              </div>
            </div>
          </section>

          <aside class="panel-metallic vessel-stage bracketed" aria-label="Containment Specimen Vessel">
            <div class="control-header" style="width:100%;">
              <span class="section-heading">Specimen Containment</span>
              <span class="badge badge-cyan">${summary.unlockedAchievements}/14 Discoveries</span>
            </div>
            <canvas id="menu-preview-canvas" class="vessel-canvas" width="360" height="340"></canvas>
            <span class="muted-copy font-mono" style="font-size:0.78rem;">
              W(x,y,t) = Σ A·D(r)·sin(kr − ωt + φ)
            </span>
          </aside>
        </div>
      </div>
    `;

    this.bindEvents(root, continueLevel);
    this.vesselCanvas = root.querySelector('#menu-preview-canvas');
    this.startVesselLoop();
  }

  bindEvents(root, continueLevel) {
    const clickSound = () => this.eventBus.emit('ui:click');

    root.querySelector('#btn-play')?.addEventListener('click', () => {
      clickSound();
      this.store.patch({ currentLevelId: 1 });
      this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: 1, guided: true });
    });

    root.querySelector('#btn-continue')?.addEventListener('click', () => {
      clickSound();
      this.store.patch({ currentLevelId: continueLevel });
      this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId: continueLevel });
    });

    root.querySelector('#btn-levels')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.LEVEL_SELECT);
    });

    root.querySelector('#btn-how-to-play')?.addEventListener('click', () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.HOW_TO_PLAY);
    });

    const goAchievements = () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.ACHIEVEMENTS);
    };
    root.querySelector('#btn-achievements')?.addEventListener('click', goAchievements);
    root.querySelector('#btn-top-ach')?.addEventListener('click', goAchievements);

    const goSettings = () => {
      clickSound();
      this.sceneManager.navigate(SCREENS.SETTINGS);
    };
    root.querySelector('#btn-settings')?.addEventListener('click', goSettings);
    root.querySelector('#btn-top-settings')?.addEventListener('click', goSettings);

    root.querySelector('#btn-top-sound')?.addEventListener('click', (e) => {
      const nextMuted = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: nextMuted });
      e.currentTarget.innerHTML = iconSound(nextMuted);
      clickSound();
    });

    root.querySelector('#btn-quit')?.addEventListener('click', () => {
      clickSound();
      this.eventBus.emit('toast:show', {
        title: 'Laboratory Session Standby',
        message: 'Progress is saved locally. You may safely close this browser tab to exit.',
        tone: 'cyan'
      });
    });
  }

  startVesselLoop() {
    if (!this.vesselCanvas) return;
    const ctx = this.vesselCanvas.getContext('2d');
    const draw = (ms) => {
      const reduced = this.store.get().settings.reducedMotion;
      drawContainmentVessel(ctx, this.vesselCanvas.width, this.vesselCanvas.height, {
        species: 'orchid',
        state: 'vibrant',
        time: reduced ? 0 : ms * 0.001
      });
      this.rafId = window.requestAnimationFrame(draw);
    };
    this.rafId = window.requestAnimationFrame(draw);
  }

  unmount() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
