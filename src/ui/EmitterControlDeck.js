import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/WaveMath.js';

/**
 * Interactive emitter calibration deck featuring emitter selection tabs,
 * draggable rotary phase dial, precision sliders, fine step controls,
 * and live payload equilibrium bars.
 */
export class EmitterControlDeck {
  /**
   * @param {object} opts
   * @param {HTMLElement} opts.tabsEl
   * @param {HTMLElement} opts.bodyEl
   * @param {() => import('../physics/SimulationEngine.js').SimulationEngine} opts.getSim
   * @param {() => number} opts.getSelectedIndex
   * @param {(index: number) => void} opts.onSelectIndex
   */
  constructor({ tabsEl, bodyEl, getSim, getSelectedIndex, onSelectIndex }) {
    this.tabsEl = tabsEl;
    this.bodyEl = bodyEl;
    this.getSim = getSim;
    this.getSelectedIndex = getSelectedIndex;
    this.onSelectIndex = onSelectIndex;
    this._dialCleanup = null;
  }

  /**
   * Rebuild the emitter tabs and control widgets for the currently selected emitter.
   */
  render() {
    this.cleanupDial();
    const sim = this.getSim();
    if (!sim) return;

    const playerEmitters = sim.getPlayerEmitters();
    const selectedIdx = Math.min(this.getSelectedIndex(), Math.max(0, playerEmitters.length - 1));
    const emitter = playerEmitters[selectedIdx];

    this.tabsEl.innerHTML = playerEmitters
      .map(
        (em, idx) => `
      <button
        type="button"
        class="tab-btn ${idx === selectedIdx ? 'is-active' : ''}"
        data-emitter-idx="${idx}"
      >${em.label}</button>`
      )
      .join('');

    this.tabsEl.querySelectorAll('[data-emitter-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onSelectIndex(Number(btn.getAttribute('data-emitter-idx')));
      });
    });

    if (!emitter) {
      this.bodyEl.innerHTML = `<p class="muted-copy">No tunable emitters in this chamber.</p>`;
      return;
    }

    const phaseRad = ((emitter.phaseDeg * Math.PI) / 180).toFixed(2);

    this.bodyEl.innerHTML = `
      <div class="control-card">
        <div class="control-header">
          <span class="section-heading">Phase Offset (φ)</span>
          <span class="badge ${emitter.lockPhase ? 'badge-amber' : 'badge-cyan'}">
            ${emitter.lockPhase ? 'Hardware Locked' : `${emitter.phaseDeg}° · ${phaseRad} rad`}
          </span>
        </div>
        <div class="phase-dial-row">
          <div
            id="phase-dial"
            class="phase-dial"
            role="slider"
            tabindex="0"
            aria-label="Phase angle dial"
            aria-valuemin="0"
            aria-valuemax="355"
            aria-valuenow="${emitter.phaseDeg}"
            aria-valuetext="${emitter.phaseDeg} degrees"
            aria-disabled="${emitter.lockPhase}"
          >
            <div
              id="phase-dial-needle"
              class="phase-dial-needle"
              style="transform: translate(-50%, 0) rotate(${emitter.phaseDeg - 90}deg);"
            ></div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:0.45rem;">
            <input
              id="slider-phase"
              class="input-range"
              type="range"
              min="0"
              max="355"
              step="${PHYSICS_DEFAULTS.phaseStepDeg}"
              value="${emitter.phaseDeg}"
              ${emitter.lockPhase ? 'disabled' : ''}
              aria-label="Phase offset degrees"
            />
            <div class="step-buttons">
              <button class="btn btn-sm" data-phase-delta="-15" type="button" ${emitter.lockPhase ? 'disabled' : ''}>-15°</button>
              <button class="btn btn-sm" data-phase-delta="-5" type="button" ${emitter.lockPhase ? 'disabled' : ''}>-5°</button>
              <button class="btn btn-sm" data-phase-delta="5" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+5°</button>
              <button class="btn btn-sm" data-phase-delta="15" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+15°</button>
              <button class="btn btn-sm btn-cyan" data-phase-delta="180" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+180°</button>
            </div>
          </div>
        </div>
      </div>

      <div class="control-card">
        <div class="control-header">
          <span class="section-heading">Amplitude (A)</span>
          <span id="readout-amp" class="badge ${emitter.lockAmplitude ? 'badge-amber' : 'badge-neon'}">
            ${emitter.lockAmplitude ? `Locked (${emitter.amplitude.toFixed(2)})` : emitter.amplitude.toFixed(2)}
          </span>
        </div>
        <input
          id="slider-amp"
          class="input-range"
          type="range"
          min="${emitter.minAmplitude}"
          max="${emitter.maxAmplitude}"
          step="${PHYSICS_DEFAULTS.ampStep}"
          value="${emitter.amplitude}"
          ${emitter.lockAmplitude ? 'disabled' : ''}
          aria-label="Emitter amplitude"
        />
        <div class="step-buttons">
          <button class="btn btn-sm" data-amp-delta="-0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-0.25</button>
          <button class="btn btn-sm" data-amp-delta="-0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-0.05</button>
          <button class="btn btn-sm" data-amp-delta="0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+0.05</button>
          <button class="btn btn-sm" data-amp-delta="0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+0.25</button>
        </div>
      </div>

      ${
        !emitter.lockPosition
          ? `
        <div class="control-card">
          <div class="control-header">
            <span class="section-heading">Emitter Position (x)</span>
            <span id="readout-pos" class="font-mono">${emitter.x.toFixed(1)}</span>
          </div>
          <input
            id="slider-pos"
            class="input-range"
            type="range"
            min="${emitter.minX}"
            max="${emitter.maxX}"
            step="1"
            value="${emitter.x}"
            aria-label="Emitter horizontal position"
          />
        </div>
      `
          : ''
      }

      ${
        emitter.allowToggle
          ? `
        <div class="control-card">
          <div class="control-header">
            <span>Emitter Active</span>
            <button id="btn-toggle-emitter" class="btn btn-sm ${emitter.enabled ? 'btn-primary' : ''}" type="button">
              ${emitter.enabled ? 'Online' : 'Standby'}
            </button>
          </div>
        </div>
      `
          : ''
      }

      <div id="payload-telemetry-list" class="control-card" aria-label="Specimen Equilibrium Telemetry"></div>
    `;

    this.bindControlEvents(selectedIdx, emitter);
    this.updateDynamicReadouts();
  }

  bindControlEvents(selectedIdx, emitter) {
    const sim = this.getSim();
    const phaseSlider = this.bodyEl.querySelector('#slider-phase');
    const ampSlider = this.bodyEl.querySelector('#slider-amp');
    const posSlider = this.bodyEl.querySelector('#slider-pos');
    const dial = this.bodyEl.querySelector('#phase-dial');

    phaseSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'phase', Number(phaseSlider.value));
      this.syncWidgets(emitter);
    });
    phaseSlider?.addEventListener('change', () => sim.commitGesture());

    ampSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'amplitude', Number(ampSlider.value));
      this.syncWidgets(emitter);
    });
    ampSlider?.addEventListener('change', () => sim.commitGesture());

    posSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'position', Number(posSlider.value));
      this.syncWidgets(emitter);
    });
    posSlider?.addEventListener('change', () => sim.commitGesture());

    this.bodyEl.querySelectorAll('[data-phase-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.getAttribute('data-phase-delta'));
        sim.adjustEmitter(selectedIdx, 'phase', normalizeDegrees(emitter.phaseDeg + delta));
        sim.commitGesture();
        this.syncWidgets(emitter);
      });
    });

    this.bodyEl.querySelectorAll('[data-amp-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.getAttribute('data-amp-delta'));
        sim.adjustEmitter(selectedIdx, 'amplitude', emitter.amplitude + delta);
        sim.commitGesture();
        this.syncWidgets(emitter);
      });
    });

    this.bodyEl.querySelector('#btn-toggle-emitter')?.addEventListener('click', () => {
      sim.adjustEmitter(selectedIdx, 'toggle', !emitter.enabled);
      sim.commitGesture();
      this.render();
    });

    // Pointer-draggable rotary phase dial
    if (dial && !emitter.lockPhase) {
      let dragging = false;
      const applyPointer = (clientX, clientY) => {
        const rect = dial.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const angleRad = Math.atan2(clientY - cy, clientX - cx);
        const deg = normalizeDegrees(Math.round((angleRad * 180) / Math.PI / 5) * 5);
        sim.adjustEmitter(selectedIdx, 'phase', deg);
        this.syncWidgets(emitter);
      };

      const onPointerMove = (e) => {
        if (!dragging) return;
        applyPointer(e.clientX, e.clientY);
      };

      const onPointerUp = () => {
        if (!dragging) return;
        dragging = false;
        sim.commitGesture();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };

      const onPointerDown = (e) => {
        dragging = true;
        applyPointer(e.clientX, e.clientY);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
      };

      dial.addEventListener('pointerdown', onPointerDown);
      this._dialCleanup = () => {
        dial.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };
    }
  }

  /**
   * Synchronize slider and dial visuals without rebuilding DOM nodes during drag.
   */
  syncWidgets(emitter) {
    const phaseSlider = this.bodyEl.querySelector('#slider-phase');
    const needle = this.bodyEl.querySelector('#phase-dial-needle');
    const dial = this.bodyEl.querySelector('#phase-dial');
    const phaseBadge = this.bodyEl.querySelector('.control-card .badge');
    const ampSlider = this.bodyEl.querySelector('#slider-amp');
    const ampReadout = this.bodyEl.querySelector('#readout-amp');
    const posSlider = this.bodyEl.querySelector('#slider-pos');
    const posReadout = this.bodyEl.querySelector('#readout-pos');

    if (phaseSlider) phaseSlider.value = String(emitter.phaseDeg);
    if (needle) needle.style.transform = `translate(-50%, 0) rotate(${emitter.phaseDeg - 90}deg)`;
    if (dial) {
      dial.setAttribute('aria-valuenow', String(emitter.phaseDeg));
      dial.setAttribute('aria-valuetext', `${emitter.phaseDeg} degrees`);
    }
    if (phaseBadge && !emitter.lockPhase) {
      const rad = ((emitter.phaseDeg * Math.PI) / 180).toFixed(2);
      phaseBadge.textContent = `${emitter.phaseDeg}° · ${rad} rad`;
    }
    if (ampSlider) ampSlider.value = String(emitter.amplitude);
    if (ampReadout && !emitter.lockAmplitude) ampReadout.textContent = emitter.amplitude.toFixed(2);
    if (posSlider) posSlider.value = String(emitter.x);
    if (posReadout) posReadout.textContent = emitter.x.toFixed(1);
  }

  /**
   * Refresh live specimen position, RMS ripple, and lock bars each frame.
   */
  updateDynamicReadouts() {
    const sim = this.getSim();
    const listEl = this.bodyEl.querySelector('#payload-telemetry-list');
    if (!sim || !listEl) return;

    listEl.innerHTML = sim.payloads
      .map((p) => {
        const lockPct = Math.round(p.getLockRatio() * 100);
        const offset = (p.x - p.targetX).toFixed(1);
        const stateText = p.isLocked
          ? 'Locked'
          : p.inTargetZone && p.isCalm
          ? `Stabilizing ${lockPct}%`
          : p.isCalm
          ? 'Centering...'
          : 'High Ripple';
        const badgeCls = p.isLocked
          ? 'badge-neon'
          : p.inTargetZone && p.isCalm
          ? 'badge-cyan'
          : 'badge-amber';

        return `
          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div class="control-header">
              <span style="font-size:0.82rem;font-weight:600;">${p.label}</span>
              <span class="badge ${badgeCls}">${stateText}</span>
            </div>
            <div class="control-header muted-copy" style="font-size:0.75rem;">
              <span>Δx: ${offset}</span>
              <span>Ripple RMS: ${p.localRms.toFixed(2)} / ${p.calmThreshold.toFixed(2)}</span>
            </div>
            <div style="height:6px;border-radius:999px;background:rgba(124,214,174,0.14);overflow:hidden;">
              <div style="height:100%;width:${lockPct}%;background:linear-gradient(90deg,var(--accent-cyan),var(--accent-neon));"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  cleanupDial() {
    if (this._dialCleanup) {
      this._dialCleanup();
      this._dialCleanup = null;
    }
  }

  destroy() {
    this.cleanupDial();
  }
}
