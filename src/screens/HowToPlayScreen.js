import { SCREENS } from '../config/constants.js';
import { renderEmblem } from '../ui/Icons.js';

/**
 * How To Play Screen — Wave Interference Physics & Controls Field Manual.
 */
export class HowToPlayScreen {
  constructor({ sceneManager, eventBus }) {
    this.sceneManager = sceneManager;
    this.eventBus = eventBus;
  }

  mount(root) {
    root.innerHTML = `
      <div class="lab-page">
        <header class="lab-topbar">
          <div style="display:flex;align-items:center;gap:12px;">
            <button type="button" class="btn btn-metal" id="btn-htp-back">← MENU</button>
            ${renderEmblem(34)}
            <div>
              <span class="label-meta text-cyan">LABORATORY FIELD MANUAL</span>
              <h2 class="font-display" style="font-size:1.2rem;">HOW TO PLAY</h2>
            </div>
          </div>
          <button type="button" class="btn btn-emerald" id="btn-htp-play">PLAY CHAMBER 01</button>
        </header>

        <div class="lab-scroll-body">
          <div class="cards-grid-2" style="max-width:1080px;margin:0 auto;">
            <section class="holo-panel" style="padding:16px;">
              <span class="label-meta text-cyan">1. DESTRUCTIVE INTERFERENCE</span>
              <h3 style="margin:6px 0 8px;font-size:1.05rem;">Cancel the Disturbance Wave</h3>
              <p style="color:var(--text-secondary);font-size:0.86rem;line-height:1.5;">
                Crimson disturbance beacons emit continuous radial acoustic waves that agitate the botanical specimen. Adjust your cyan/violet emitter phase (0°–359°) and amplitude (%) so your waves arrive 180° out of phase at the Target Zone, flattening the net wave energy.
              </p>
            </section>

            <section class="holo-panel holo-panel--emerald" style="padding:16px;">
              <span class="label-meta text-emerald">2. TARGET RMS & LOCKING</span>
              <h3 style="margin:6px 0 8px;font-size:1.05rem;">Achieve Botanical Equilibrium</h3>
              <p style="color:var(--text-secondary);font-size:0.86rem;line-height:1.5;">
                Each chamber specifies a Target RMS threshold (e.g., RMS ≤ 0.26). When the specimen settles inside the emerald Target Zone below the calm threshold, hold steady or press <strong>SUBMIT</strong> to lock in your calibration.
              </p>
            </section>

            <section class="holo-panel holo-panel--violet" style="padding:16px;">
              <span class="label-meta text-violet">3. MULTI-EMITTER & BAFFLES</span>
              <h3 style="margin:6px 0 8px;font-size:1.05rem;">Vector Superposition</h3>
              <p style="color:var(--text-secondary);font-size:0.86rem;line-height:1.5;">
                Later chambers introduce Emitter B/C/D, attenuation baffles that cast wave shadows, and movable emitter pods. Drag unlocked emitters directly in the spatial arena and combine their wave vectors.
              </p>
            </section>

            <section class="holo-panel" style="padding:16px;">
              <span class="label-meta text-cyan">4. LABORATORY CONTROLS</span>
              <div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span></span><span>Pan spatial arena view</span></div>
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">←</span><span class="keycap">→</span></span><span>Adjust selected emitter phase</span></div>
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">↑</span><span class="keycap">↓</span></span><span>Adjust selected emitter amplitude</span></div>
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">Space</span></span><span>Cycle / select emitter</span></div>
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">R</span> / <span class="keycap">Z</span></span><span>Reset chamber / Undo step</span></div>
                <div class="control-hint-row"><span class="keycap-group"><span class="keycap">Enter</span> / <span class="keycap">Esc</span></span><span>Submit calibration / Pause</span></div>
              </div>
            </section>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-htp-back')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });
    root.querySelector('#btn-htp-play')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId: 1 });
    });
  }
}
