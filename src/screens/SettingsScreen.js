import { DEFAULT_SETTINGS, GRAPHICS_QUALITY, OVERLAYS, SCREENS } from '../config/constants.js';

/**
 * Settings screen managing Master/Music/SFX audio volumes, mute state,
 * fullscreen display, graphics quality, reduced motion, and guarded progress reset.
 */
export class SettingsScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.returnToGameplay = false;
  }

  mount(root, params = {}) {
    this.returnToGameplay = Boolean(params.returnToGameplay);
    this.render(root);
  }

  render(root) {
    const { settings } = this.store.get();
    const isFullscreen = Boolean(document.fullscreenElement);

    root.innerHTML = `
      <div class="screen-container">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-settings-back" class="btn btn-sm" type="button">
              ${this.returnToGameplay ? 'Back to Chamber' : 'Back to Menu'}
            </button>
            <div>
              <h1 class="screen-heading">Laboratory Settings</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Calibrate audio synthesis, visual fidelity, and motion preferences.</p>
            </div>
          </div>
        </header>

        <div class="settings-grid">
          <section class="panel-glass" style="padding:1.25rem;display:flex;flex-direction:column;gap:0.85rem;">
            <h2 class="section-heading">Audio Telemetry</h2>
            <div class="setting-row">
              <span>Mute All Audio</span>
              <button
                id="toggle-mute"
                class="toggle-switch"
                type="button"
                role="switch"
                aria-checked="${settings.muted}"
                aria-label="Mute all audio"
              >
                <span class="toggle-switch-knob"></span>
              </button>
            </div>

            <label class="control-card">
              <span class="control-header">
                <span>Master Volume</span>
                <span id="val-master" class="font-mono">${Math.round(settings.masterVolume * 100)}%</span>
              </span>
              <input id="range-master" class="input-range" type="range" min="0" max="100" value="${Math.round(settings.masterVolume * 100)}" />
            </label>

            <label class="control-card">
              <span class="control-header">
                <span>Ambient Lab Music</span>
                <span id="val-music" class="font-mono">${Math.round(settings.musicVolume * 100)}%</span>
              </span>
              <input id="range-music" class="input-range" type="range" min="0" max="100" value="${Math.round(settings.musicVolume * 100)}" />
            </label>

            <label class="control-card">
              <span class="control-header">
                <span>Wave &amp; UI Effects</span>
                <span id="val-sfx" class="font-mono">${Math.round(settings.sfxVolume * 100)}%</span>
              </span>
              <input id="range-sfx" class="input-range" type="range" min="0" max="100" value="${Math.round(settings.sfxVolume * 100)}" />
            </label>
          </section>

          <section class="panel-glass" style="padding:1.25rem;display:flex;flex-direction:column;gap:0.85rem;">
            <h2 class="section-heading">Display &amp; Accessibility</h2>

            <div class="setting-row">
              <div>
                <div>Fullscreen Chamber</div>
                <span class="muted-copy" style="font-size:0.8rem;">Toggle immersive laboratory viewport</span>
              </div>
              <button id="btn-fullscreen" class="btn btn-sm btn-cyan" type="button">
                ${isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              </button>
            </div>

            <div class="setting-row">
              <div>
                <label for="select-graphics">Graphics Quality</label>
                <div class="muted-copy" style="font-size:0.8rem;">Controls blur shaders and spore density</div>
              </div>
              <select id="select-graphics" class="btn btn-sm" style="background:rgba(7,22,16,0.95);">
                <option value="${GRAPHICS_QUALITY.HIGH}" ${settings.graphicsQuality === GRAPHICS_QUALITY.HIGH ? 'selected' : ''}>High</option>
                <option value="${GRAPHICS_QUALITY.BALANCED}" ${settings.graphicsQuality === GRAPHICS_QUALITY.BALANCED ? 'selected' : ''}>Balanced</option>
                <option value="${GRAPHICS_QUALITY.LOW}" ${settings.graphicsQuality === GRAPHICS_QUALITY.LOW ? 'selected' : ''}>Low (Fast)</option>
              </select>
            </div>

            <div class="setting-row">
              <div>
                <div>Reduced Motion</div>
                <span class="muted-copy" style="font-size:0.8rem;">Minimizes backdrop motion and screen transitions</span>
              </div>
              <button
                id="toggle-motion"
                class="toggle-switch"
                type="button"
                role="switch"
                aria-checked="${settings.reducedMotion}"
                aria-label="Reduced motion"
              >
                <span class="toggle-switch-knob"></span>
              </button>
            </div>

            <div class="setting-row">
              <div>
                <div>Show Keyboard Hints</div>
                <span class="muted-copy" style="font-size:0.8rem;">Display shortcut strip in the Objective panel</span>
              </div>
              <button
                id="toggle-hints"
                class="toggle-switch"
                type="button"
                role="switch"
                aria-checked="${settings.showControlHints}"
                aria-label="Show keyboard hints"
              >
                <span class="toggle-switch-knob"></span>
              </button>
            </div>

            <div class="hairline-divider"></div>

            <div class="setting-row">
              <div>
                <div>Saved Progression</div>
                <div class="muted-copy" style="font-size:0.8rem;">Clear unlocked chambers, stars, and badges</div>
              </div>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                <button id="btn-reset-settings" class="btn btn-sm" type="button">Reset Settings</button>
                <button id="btn-reset-progress" class="btn btn-sm btn-danger" type="button">Reset Progress</button>
                <button id="btn-apply-settings" class="btn btn-sm btn-primary" type="button">Apply</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    `;

    this.bindEvents(root);
  }

  bindEvents(root) {
    root.querySelector('#btn-settings-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      if (this.returnToGameplay) {
        this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId: this.store.get().currentLevelId });
      } else {
        this.sceneManager.navigate(SCREENS.MAIN_MENU);
      }
    });

    root.querySelector('#toggle-mute')?.addEventListener('click', (e) => {
      const next = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: next });
      e.currentTarget.setAttribute('aria-checked', String(next));
      this.eventBus.emit('audio:calibrated');
      this.eventBus.emit('ui:click');
    });

    const bindSlider = (id, labelId, key) => {
      const el = root.querySelector(`#${id}`);
      const label = root.querySelector(`#${labelId}`);
      el?.addEventListener('input', () => {
        const val = Number(el.value) / 100;
        if (label) label.textContent = `${el.value}%`;
        this.store.updateSettings({ [key]: val });
        this.eventBus.emit('audio:calibrated');
      });
    };

    bindSlider('range-master', 'val-master', 'masterVolume');
    bindSlider('range-music', 'val-music', 'musicVolume');
    bindSlider('range-sfx', 'val-sfx', 'sfxVolume');

    root.querySelector('#select-graphics')?.addEventListener('change', (e) => {
      this.eventBus.emit('ui:click');
      this.store.updateSettings({ graphicsQuality: e.target.value });
    });

    root.querySelector('#toggle-motion')?.addEventListener('click', (e) => {
      const next = !this.store.get().settings.reducedMotion;
      this.store.updateSettings({ reducedMotion: next });
      e.currentTarget.setAttribute('aria-checked', String(next));
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-fullscreen')?.addEventListener('click', async () => {
      this.eventBus.emit('ui:click');
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        this.eventBus.emit('toast:show', {
          title: 'Fullscreen Unavailable',
          message: 'Your browser blocked fullscreen entry in this context.',
          tone: 'amber'
        });
      }
      this.render(root);
    });

    root.querySelector('#toggle-hints')?.addEventListener('click', (e) => {
      const next = !this.store.get().settings.showControlHints;
      this.store.updateSettings({ showControlHints: next });
      e.currentTarget.setAttribute('aria-checked', String(next));
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-reset-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.store.updateSettings({ ...DEFAULT_SETTINGS });
      this.render(root);
      this.eventBus.emit('toast:show', {
        title: 'Settings Restored',
        message: 'Audio, graphics, and control preferences reset to defaults.',
        tone: 'cyan'
      });
    });

    root.querySelector('#btn-apply-settings')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.eventBus.emit('toast:show', {
        title: 'Settings Saved',
        message: 'Laboratory audio and visual preferences are active.',
        tone: 'neon'
      });
    });

    root.querySelector('#btn-reset-progress')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.openOverlay(OVERLAYS.RESET_CONFIRM, {
        onConfirm: () => {
          this.eventBus.emit('progress:reset');
          this.eventBus.emit('toast:show', {
            title: 'Laboratory Progress Reset',
            message: 'Chamber progression has been restored to Chamber 01.',
            tone: 'amber'
          });
        }
      });
    });
  }

  unmount() {}
}
