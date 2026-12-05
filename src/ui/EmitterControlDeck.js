const EMITTER_HEX = {
  cyan: '#00e5ff',
  violet: '#9b43ff',
  emerald: '#00ff85',
  amber: '#ffb83f',
  blue: '#38bdf8',
  red: '#ff365d'
};

/**
 * Floating Holographic Rotary Emitter Control Pods.
 * Displays simultaneous independent floating pods for all player emitters
 * with interactive circular rotary Phase dials, Amplitude sliders, and real-time sync.
 */
export class EmitterControlDeck {
  constructor(rootEl, callbacks) {
    this.rootEl = rootEl;
    this.callbacks = callbacks;
    this.panelRefs = [];
  }

  render(sim, selectedIndex) {
    if (!this.rootEl || !sim) return;
    const playerEmitters = sim.getPlayerEmitters();
    this.panelRefs = [];

    if (!playerEmitters.length) {
      this.rootEl.innerHTML = '';
      return;
    }

    this.rootEl.classList.toggle('is-multi', playerEmitters.length > 2);

    this.rootEl.innerHTML = playerEmitters
      .map((em, idx) => {
        const isActive = idx === selectedIndex;
        const ampPct = Math.round((em.amplitude ?? 0) * 100);
        const phaseDeg = Math.round(em.phaseDeg ?? 0);
        const freqVal = (em.frequency ?? 1).toFixed(2);
        const colorHex = EMITTER_HEX[em.color] || '#00e5ff';

        const phaseSliderId = isActive ? 'id="slider-phase"' : '';
        const ampSliderId = isActive ? 'id="slider-amp"' : '';
        const phaseReadoutId = isActive ? 'id="readout-phase"' : '';
        const ampReadoutId = isActive ? 'id="readout-amp"' : '';

        return `
          <section class="emitter-pod ${isActive ? 'is-active' : ''}" data-emitter-panel="${idx}">
            <div class="emitter-pod-head">
              <div class="emitter-pod-title">
                <span class="emitter-dot" style="color:${colorHex};background:${colorHex};"></span>
                <span>${em.label}</span>
              </div>
              <div style="display:flex;align-items:center;gap:0.35rem;">
                ${
                  em.canToggle
                    ? `<button class="btn btn-sm" data-toggle-emitter="${idx}" type="button">${
                        em.enabled ? 'ON' : 'OFF'
                      }</button>`
                    : ''
                }
                <button class="btn btn-sm ${isActive ? 'btn-primary' : ''}" data-emitter-tab="${idx}" type="button">
                  ${isActive ? 'ACTIVE' : 'FOCUS'}
                </button>
              </div>
            </div>

            <div class="phase-dial-row">
              <div class="phase-dial" data-phase-dial="${idx}" title="Drag to rotate Phase">
                <div
                  class="phase-dial-needle"
                  data-phase-needle="${idx}"
                  style="transform: translate(-50%, -100%) rotate(${phaseDeg}deg);"
                ></div>
                <div class="phase-dial-center"></div>
              </div>
              <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:0.32rem;">
                <div class="control-header">
                  <span class="label-meta">Phase</span>
                  <span class="mono" ${phaseReadoutId} data-phase-readout="${idx}" style="color:var(--accent-cyan);font-weight:700;font-size:0.84rem;">${phaseDeg}°</span>
                </div>
                <input
                  class="lab-range"
                  ${phaseSliderId}
                  data-phase-slider="${idx}"
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value="${phaseDeg}"
                  aria-label="${em.label} Phase degrees"
                />
                <div class="step-buttons">
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-phase-delta="-15" type="button">-15°</button>
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-phase-delta="-1" type="button">-1°</button>
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-phase-delta="1" type="button">+1°</button>
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-phase-delta="15" type="button">+15°</button>
                </div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:0.28rem;">
              <div class="control-header">
                <span class="label-meta">Amplitude</span>
                <div style="display:flex;align-items:center;gap:0.35rem;">
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-amp-delta="-0.05" type="button">-5%</button>
                  <span class="mono" ${ampReadoutId} data-amp-readout="${idx}" style="color:var(--accent-neon);font-weight:700;font-size:0.84rem;min-width:44px;text-align:center;">${ampPct}%</span>
                  <button class="btn btn-sm" data-emitter-idx="${idx}" data-amp-delta="0.05" type="button">+5%</button>
                </div>
              </div>
              <input
                class="lab-range"
                ${ampSliderId}
                data-amp-slider="${idx}"
                type="range"
                min="0"
                max="1.5"
                step="0.01"
                value="${(em.amplitude ?? 0).toFixed(2)}"
                aria-label="${em.label} Amplitude percent"
              />
            </div>

            ${
              em.canAdjustFreq
                ? `
                  <div style="display:flex;flex-direction:column;gap:0.22rem;">
                    <div class="control-header">
                      <span class="label-meta">Frequency</span>
                      <span class="mono" data-freq-readout="${idx}" style="color:var(--accent-violet);font-size:0.78rem;">${freqVal}×</span>
                    </div>
                    <input
                      class="lab-range"
                      data-freq-slider="${idx}"
                      type="range"
                      min="0.6"
                      max="1.8"
                      step="0.05"
                      value="${freqVal}"
                      aria-label="${em.label} Frequency multiplier"
                    />
                  </div>
                `
                : ''
            }

            ${
              em.canMove
                ? `
                  <div class="control-header" style="padding-top:0.12rem;">
                    <span class="label-meta mono" data-pos-readout="${idx}">(${Math.round(em.x)}, ${Math.round(em.y ?? 50)})</span>
                    <div class="step-buttons">
                      <button class="btn btn-sm" data-emitter-idx="${idx}" data-pos-dx="-3" data-pos-dy="0" type="button">◀</button>
                      <button class="btn btn-sm" data-emitter-idx="${idx}" data-pos-dx="0" data-pos-dy="-3" type="button">▲</button>
                      <button class="btn btn-sm" data-emitter-idx="${idx}" data-pos-dx="0" data-pos-dy="3" type="button">▼</button>
                      <button class="btn btn-sm" data-emitter-idx="${idx}" data-pos-dx="3" data-pos-dy="0" type="button">▶</button>
                    </div>
                  </div>
                `
                : ''
            }
          </section>
        `;
      })
      .join('');

    playerEmitters.forEach((_, idx) => {
      const panelEl = this.rootEl.querySelector(`[data-emitter-panel="${idx}"]`);
      if (!panelEl) return;
      this.panelRefs[idx] = {
        phaseSlider: panelEl.querySelector(`[data-phase-slider="${idx}"]`),
        phaseReadout: panelEl.querySelector(`[data-phase-readout="${idx}"]`),
        phaseNeedle: panelEl.querySelector(`[data-phase-needle="${idx}"]`),
        ampSlider: panelEl.querySelector(`[data-amp-slider="${idx}"]`),
        ampReadout: panelEl.querySelector(`[data-amp-readout="${idx}"]`),
        freqSlider: panelEl.querySelector(`[data-freq-slider="${idx}"]`),
        freqReadout: panelEl.querySelector(`[data-freq-readout="${idx}"]`),
        posReadout: panelEl.querySelector(`[data-pos-readout="${idx}"]`)
      };
    });

    this.bindEvents(sim);
  }

  bindEvents(sim) {
    const playerEmitters = sim.getPlayerEmitters();

    // Panel focus click
    this.rootEl.querySelectorAll('[data-emitter-panel]').forEach((panel) => {
      panel.addEventListener('pointerdown', () => {
        const idx = Number(panel.dataset.emitterPanel);
        this.callbacks.onSelectEmitter(idx);
      });
    });

    this.rootEl.querySelectorAll('[data-emitter-tab]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onSelectEmitter(Number(btn.dataset.emitterTab));
      });
    });

    // Interactive circular rotary phase dial drag
    this.rootEl.querySelectorAll('[data-phase-dial]').forEach((dial) => {
      const idx = Number(dial.dataset.phaseDial);
      const updateFromPointer = (ev) => {
        const rect = dial.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const rad = Math.atan2(ev.clientX - cx, -(ev.clientY - cy));
        const deg = ((Math.round((rad * 180) / Math.PI) % 360) + 360) % 360;
        this.callbacks.onAdjust(idx, 'phase', deg);
      };

      dial.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        dial.setPointerCapture(e.pointerId);
        this.callbacks.onSelectEmitter(idx);
        updateFromPointer(e);

        const onMove = (me) => updateFromPointer(me);
        const onUp = () => {
          dial.removeEventListener('pointermove', onMove);
          dial.removeEventListener('pointerup', onUp);
          dial.removeEventListener('pointercancel', onUp);
          this.callbacks.onCommit();
        };
        dial.addEventListener('pointermove', onMove);
        dial.addEventListener('pointerup', onUp);
        dial.addEventListener('pointercancel', onUp);
      });
    });

    this.rootEl.querySelectorAll('[data-phase-slider]').forEach((slider) => {
      const idx = Number(slider.dataset.phaseSlider);
      slider.addEventListener('input', (e) => {
        this.callbacks.onAdjust(idx, 'phase', Number(e.target.value));
      });
      slider.addEventListener('change', () => this.callbacks.onCommit());
    });

    this.rootEl.querySelectorAll('[data-amp-slider]').forEach((slider) => {
      const idx = Number(slider.dataset.ampSlider);
      slider.addEventListener('input', (e) => {
        this.callbacks.onAdjust(idx, 'amplitude', Number(e.target.value));
      });
      slider.addEventListener('change', () => this.callbacks.onCommit());
    });

    this.rootEl.querySelectorAll('[data-freq-slider]').forEach((slider) => {
      const idx = Number(slider.dataset.freqSlider);
      slider.addEventListener('input', (e) => {
        this.callbacks.onAdjust(idx, 'frequency', Number(e.target.value));
      });
      slider.addEventListener('change', () => this.callbacks.onCommit());
    });

    this.rootEl.querySelectorAll('[data-phase-delta]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.emitterIdx);
        const em = playerEmitters[idx];
        if (!em) return;
        const delta = Number(btn.dataset.phaseDelta);
        this.callbacks.onAdjust(idx, 'phase', em.phaseDeg + delta);
        this.callbacks.onCommit();
      });
    });

    this.rootEl.querySelectorAll('[data-amp-delta]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.emitterIdx);
        const em = playerEmitters[idx];
        if (!em) return;
        const delta = Number(btn.dataset.ampDelta);
        this.callbacks.onAdjust(idx, 'amplitude', em.amplitude + delta);
        this.callbacks.onCommit();
      });
    });

    this.rootEl.querySelectorAll('[data-pos-dx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.emitterIdx);
        const em = playerEmitters[idx];
        if (!em) return;
        const dx = Number(btn.dataset.posDx);
        const dy = Number(btn.dataset.posDy);
        this.callbacks.onAdjust(idx, 'position', em.x + dx, (em.y ?? 50) + dy);
        this.callbacks.onCommit();
      });
    });

    this.rootEl.querySelectorAll('[data-toggle-emitter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.toggleEmitter);
        const em = playerEmitters[idx];
        if (!em) return;
        this.callbacks.onAdjust(idx, 'toggle', !em.enabled);
        this.callbacks.onCommit();
      });
    });
  }

  syncValues(sim, selectedIndex) {
    if (!sim) return;
    const playerEmitters = sim.getPlayerEmitters();
    playerEmitters.forEach((em, idx) => {
      const refs = this.panelRefs[idx];
      if (!refs) return;
      const phase = Math.round(em.phaseDeg);
      const ampPct = Math.round(em.amplitude * 100);

      if (refs.phaseSlider) refs.phaseSlider.value = String(phase);
      if (refs.phaseReadout) refs.phaseReadout.textContent = `${phase}°`;
      if (refs.phaseNeedle) {
        refs.phaseNeedle.style.transform = `translate(-50%, -100%) rotate(${phase}deg)`;
      }
      if (refs.ampSlider) refs.ampSlider.value = em.amplitude.toFixed(2);
      if (refs.ampReadout) refs.ampReadout.textContent = `${ampPct}%`;
      if (refs.freqSlider) refs.freqSlider.value = em.frequency.toFixed(2);
      if (refs.freqReadout) refs.freqReadout.textContent = `${em.frequency.toFixed(2)}×`;
      if (refs.posReadout) refs.posReadout.textContent = `(${Math.round(em.x)}, ${Math.round(em.y ?? 50)})`;

      const panelEl = this.rootEl.querySelector(`[data-emitter-panel="${idx}"]`);
      if (panelEl) panelEl.classList.toggle('is-active', idx === selectedIndex);
    });
  }
}
