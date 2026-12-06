import { GRAPHICS_QUALITY, OVERLAYS, SCREENS } from '../config/constants.js';
import { renderEmblem } from '../ui/Icons.js';

/**
 * Laboratory Settings Screen — Audio, Graphics Quality, Accessibility, and Save Reset.
 */
export class SettingsScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
  }

  mount(root, params = {}) {
    const returnTo = params.returnTo || SCREENS.MAIN_MENU;
    const returnLevelId = params.levelId || this.store.get().currentLevelId || 1;
    const s = this.store.get().settings;

    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="button" class="btn btn-metal" id="btn-set-back">← BACK</button>
            ${renderEmblem(34)}
            <div>
              <span class="label-meta text-cyan">SYSTEM CONFIGURATION</span>
              <h2 class="font-display" style="font-size:1.2rem;">LABORATORY SETTINGS</h2>
            </div>
          </div>
        </header>

        <div class="lab-scroll-body">
          <section class="holo-panel center-stage-card" style="display:flex;flex-direction:column;gap:12px;">
            <span class="label-meta text-cyan">AUDIO SYNTHESIS</span>

            <div class="setting-row">
              <div>
                <strong>Master Audio</strong>
                <p class="text-muted" style="font-size:0.78rem;">Mute or unmute all laboratory audio</p>
              </div>
              <button type="button" class="btn btn-metal" id="btn-set-mute">${s.muted ? 'MUTED' : 'ACTIVE'}</button>
            </div>

            <div class="setting-row">
              <span>Master Volume (<span class="mono" id="val-master">${Math.round(s.masterVolume * 100)}%</span>)</span>
              <input type="range" class="holo-slider" id="rng-master" min="0" max="100" value="${Math.round(s.masterVolume * 100)}" style="max-width:220px;" />
            </div>

            <div class="setting-row">
              <span>Lab Ambience (<span class="mono" id="val-music">${Math.round(s.musicVolume * 100)}%</span>)</span>
              <input type="range" class="holo-slider" id="rng-music" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" style="max-width:220px;" />
            </div>

            <div class="setting-row">
              <span>Acoustic SFX (<span class="mono" id="val-sfx">${Math.round(s.sfxVolume * 100)}%</span>)</span>
              <input type="range" class="holo-slider" id="rng-sfx" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" style="max-width:220px;" />
            </div>

            <span class="label-meta text-cyan" style="margin-top:6px;">VISUALS & CALIBRATION</span>

            <div class="setting-row">
              <div>
                <strong>Graphics Quality</strong>
                <p class="text-muted" style="font-size:0.78rem;">Wave field resolution & spore particles</p>
              </div>
              <div style="display:flex;gap:6px;">
                ${[GRAPHICS_QUALITY.HIGH, GRAPHICS_QUALITY.BALANCED, GRAPHICS_QUALITY.LOW]
                  .map(
                    (q) =>
                      `<button type="button" class="tier-tab ${s.graphicsQuality === q ? 'is-active' : ''}" data-gfx="${q}">${q}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="setting-row">
              <div>
                <strong>Fine Step Mode (1° Phase)</strong>
                <p class="text-muted" style="font-size:0.78rem;">Use 1° precision increments instead of 5°</p>
              </div>
              <button type="button" class="btn btn-metal" id="btn-set-fine">${s.fineStepMode ? 'ON (1°)' : 'OFF (5°)'}</button>
            </div>

            <div class="setting-row">
              <div>
                <strong>Reduced Motion</strong>
                <p class="text-muted" style="font-size:0.78rem;">Disable ambient spore motion & screen flashes</p>
              </div>
              <button type="button" class="btn btn-metal" id="btn-set-motion">${s.reducedMotion ? 'ON' : 'OFF'}</button>
            </div>

            <div class="setting-row" style="border-color:rgba(255,59,92,0.3);margin-top:6px;">
              <div>
                <strong class="text-red">Reset Campaign Progress</strong>
                <p class="text-muted" style="font-size:0.78rem;">Clear unlocked chambers, stars, and achievements</p>
              </div>
              <button type="button" class="btn btn-danger" id="btn-set-reset">RESET DATA</button>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btn-set-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(returnTo, returnTo === SCREENS.GAMEPLAY ? { levelId: returnLevelId } : {});
    });

    const muteBtn = root.querySelector('#btn-set-mute');
    muteBtn?.addEventListener('click', () => {
      const next = !this.store.get().settings.muted;
      this.store.updateSettings({ muted: next });
      muteBtn.textContent = next ? 'MUTED' : 'ACTIVE';
      this.eventBus.emit('ui:click');
    });

    const bindRange = (id, valId, key) => {
      const el = root.querySelector(id);
      const valEl = root.querySelector(valId);
      el?.addEventListener('input', (e) => {
        const pct = Number(e.target.value);
        if (valEl) valEl.textContent = `${pct}%`;
        this.store.updateSettings({ [key]: pct / 100 });
      });
    };
    bindRange('#rng-master', '#val-master', 'masterVolume');
    bindRange('#rng-music', '#val-music', 'musicVolume');
    bindRange('#rng-sfx', '#val-sfx', 'sfxVolume');

    root.querySelectorAll('[data-gfx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.updateSettings({ graphicsQuality: btn.dataset.gfx });
        root.querySelectorAll('[data-gfx]').forEach((b) => b.classList.toggle('is-active', b === btn));
        this.eventBus.emit('ui:click');
      });
    });

    const fineBtn = root.querySelector('#btn-set-fine');
    fineBtn?.addEventListener('click', () => {
      const next = !this.store.get().settings.fineStepMode;
      this.store.updateSettings({ fineStepMode: next });
      fineBtn.textContent = next ? 'ON (1°)' : 'OFF (5°)';
      this.eventBus.emit('ui:click');
    });

    const motionBtn = root.querySelector('#btn-set-motion');
    motionBtn?.addEventListener('click', () => {
      const next = !this.store.get().settings.reducedMotion;
      this.store.updateSettings({ reducedMotion: next });
      motionBtn.textContent = next ? 'ON' : 'OFF';
      this.eventBus.emit('ui:click');
    });

    root.querySelector('#btn-set-reset')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.openOverlay(OVERLAYS.RESET_CONFIRM);
    });
  }
}
