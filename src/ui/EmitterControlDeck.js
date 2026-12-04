import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';

/**
 * Right-panel Emitter Control Deck matching Reference 3:
 * Emitter selection, phase dial/slider, amplitude slider (%), optional frequency
 * and 2D position controls when unlocked, lock explanations, and live specimen telemetry.
 */
export class EmitterControlDeck {
  constructor({ tabsEl, bodyEl, getSim, getSelectedIndex, onSelectIndex }) {
    this.tabsEl = tabsEl;
    this.bodyEl = bodyEl;
    this.getSim = getSim;
    this.getSelectedIndex = getSelectedIndex;
    this.onSelectIndex = onSelectIndex;
    this._dialCleanup = null;
  }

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
      >● ${em.label}</button>`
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

    const ampPct = Math.round(emitter.amplitude * 100);
    const hasLockedControls =
      emitter.lockPhase || emitter.lockAmplitude || (emitter.lockFrequency && emitter.lockPosition);

    this.bodyEl.innerHTML = `
      <div class="control-card" style="padding:0.55rem 0.78rem;">
        <div class="control-header">
          <span class="telemetry-label">Selected: ${emitter.label}</span>
          <span id="readout-emitter-status" class="badge ${emitter.enabled ? 'badge-neon' : ''}">
            ${emitter.enabled ? 'Active' : 'Standby'} · (${emitter.x.toFixed(0)}, ${(emitter.y ?? 50).toFixed(0)})
          </span>
        </div>
      </div>

      <div class="control-card">
        <div class="control-header">
          <span class="section-heading">Phase (φ)</span>
          <span id="readout-phase" class="badge ${emitter.lockPhase ? 'badge-amber' : 'badge-cyan'}">
            ${emitter.lockPhase ? `Locked (${emitter.phaseDeg}°)` : `${emitter.phaseDeg}°`}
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
          <div style="flex:1;display:flex;flex-direction:column;gap:0.4rem;">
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
              <button class="btn btn-sm btn-cyan" data-phase-delta="180" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+180°</button>
            </div>
          </div>
        </div>
      </div>

      <div class="control-card">
        <div class="control-header">
          <span class="section-heading">Amplitude</span>
          <span id="readout-amp" class="badge ${emitter.lockAmplitude ? 'badge-amber' : 'badge-neon'}">
            ${emitter.lockAmplitude ? `Locked (${ampPct}%)` : `${ampPct}%`}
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
          <button class="btn btn-sm" data-amp-delta="-0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-25%</button>
          <button class="btn btn-sm" data-amp-delta="-0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-5%</button>
          <button class="btn btn-sm" data-amp-delta="0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+5%</button>
          <button class="btn btn-sm" data-amp-delta="0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+25%</button>
        </div>
      </div>

      ${
        !emitter.lockFrequency
          ? `
        <div class="control-card">
          <div class="control-header">
            <span class="section-heading">Wave Frequency (k)</span>
            <span id="readout-freq" class="font-mono">${emitter.k.toFixed(2)}</span>
          </div>
          <input
            id="slider-freq"
            class="input-range"
            type="range"
            min="${emitter.minK}"
            max="${emitter.maxK}"
            step="0.01"
            value="${emitter.k}"
            aria-label="Wave frequency k"
          />
        </div>
      `
          : ''
      }

      ${
        !emitter.lockPosition
          ? `
        <div class="control-card">
          <div class="control-header">
            <span class="section-heading">2D Emitter Position</span>
            <span id="readout-pos" class="font-mono">${emitter.x.toFixed(0)}, ${emitter.y.toFixed(0)}</span>
          </div>
          <input id="slider-pos-x" class="input-range" type="range" min="${emitter.minX}" max="${emitter.maxX}" step="1" value="${emitter.x}" aria-label="Emitter X position" />
          <input id="slider-pos-y" class="input-range" type="range" min="${emitter.minY}" max="${emitter.maxY}" step="1" value="${emitter.y}" aria-label="Emitter Y position" />
        </div>
      `
          : ''
      }

      ${
        emitter.allowToggle
          ? `
        <div class="control-card">
          <div class="control-header">
            <span>Emitter Power</span>
            <button id="btn-toggle-emitter" class="btn btn-sm ${emitter.enabled ? 'btn-primary' : ''}" type="button">
              ${emitter.enabled ? 'Active' : 'Standby'}
            </button>
          </div>
        </div>
      `
          : ''
      }

      ${
        hasLockedControls && (emitter.lockPhase || emitter.lockAmplitude)
          ? `<div class="muted-copy" style="font-size:0.75rem;padding:0 0.2rem;">ℹ ${emitter.lockReason}</div>`
          : ''
      }

      <div id="payload-telemetry-list" class="control-card" aria-label="Specimen Stability Telemetry"></div>
    `;

    this.bindControlEvents(selectedIdx, emitter);
    this.syncWidgets(emitter);
    this.updateDynamicReadouts();
  }

  bindControlEvents(selectedIdx, emitter) {
    const sim = this.getSim();
    const phaseSlider = this.bodyEl.querySelector('#slider-phase');
    const ampSlider = this.bodyEl.querySelector('#slider-amp');
    const freqSlider = this.bodyEl.querySelector('#slider-freq');
    const posXSlider = this.bodyEl.querySelector('#slider-pos-x');
    const posYSlider = this.bodyEl.querySelector('#slider-pos-y');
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

    freqSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'frequency', Number(freqSlider.value));
      this.syncWidgets(emitter);
    });
    freqSlider?.addEventListener('change', () => sim.commitGesture());

    posXSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'position', Number(posXSlider.value), emitter.y);
      this.syncWidgets(emitter);
    });
    posXSlider?.addEventListener('change', () => sim.commitGesture());

    posYSlider?.addEventListener('input', () => {
      sim.adjustEmitter(selectedIdx, 'position', emitter.x, Number(posYSlider.value));
      this.syncWidgets(emitter);
    });
    posYSlider?.addEventListener('change', () => sim.commitGesture());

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

  syncWidgets(emitter) {
    const phaseSlider = this.bodyEl.querySelector('#slider-phase');
    const needle = this.bodyEl.querySelector('#phase-dial-needle');
    const dial = this.bodyEl.querySelector('#phase-dial');
    const phaseBadge = this.bodyEl.querySelector('#readout-phase');
    const ampSlider = this.bodyEl.querySelector('#slider-amp');
    const ampReadout = this.bodyEl.querySelector('#readout-amp');
    const freqSlider = this.bodyEl.querySelector('#slider-freq');
    const freqReadout = this.bodyEl.querySelector('#readout-freq');
    const posXSlider = this.bodyEl.querySelector('#slider-pos-x');
    const posYSlider = this.bodyEl.querySelector('#slider-pos-y');
    const posReadout = this.bodyEl.querySelector('#readout-pos');

    if (phaseSlider) phaseSlider.value = String(emitter.phaseDeg);
    if (needle) needle.style.transform = `translate(-50%, 0) rotate(${emitter.phaseDeg - 90}deg)`;
    if (dial) {
      dial.setAttribute('aria-valuenow', String(emitter.phaseDeg));
      dial.setAttribute('aria-valuetext', `${emitter.phaseDeg} degrees`);
    }
    if (phaseBadge && !emitter.lockPhase) phaseBadge.textContent = `${emitter.phaseDeg}°`;
    if (ampSlider) ampSlider.value = String(emitter.amplitude);
    if (ampReadout && !emitter.lockAmplitude) ampReadout.textContent = `${Math.round(emitter.amplitude * 100)}%`;
    if (freqSlider) freqSlider.value = String(emitter.k);
    if (freqReadout) freqReadout.textContent = emitter.k.toFixed(2);
    if (posXSlider) posXSlider.value = String(emitter.x);
    if (posYSlider) posYSlider.value = String(emitter.y);
    if (posReadout) posReadout.textContent = `${emitter.x.toFixed(0)}, ${emitter.y.toFixed(0)}`;
  }

  updateDynamicReadouts() {
    const sim = this.getSim();
    const listEl = this.bodyEl.querySelector('#payload-telemetry-list');
    if (!sim || !listEl) return;

    listEl.innerHTML = sim.specimens
      .map((sp) => {
        const lockPct = Math.round(sp.getLockRatio() * 100);
        const stateText = sp.isLocked
          ? 'Locked'
          : sp.inTargetZone && sp.isCalm
          ? `Stabilizing ${lockPct}%`
          : sp.isCalm
          ? 'Centering'
          : 'Unstable';
        const badgeCls = sp.isLocked
          ? 'badge-neon'
          : sp.inTargetZone && sp.isCalm
          ? 'badge-cyan'
          : 'badge-amber';

        return `
          <div style="display:flex;flex-direction:column;gap:0.28rem;">
            <div class="control-header">
              <span style="font-size:0.8rem;font-weight:600;">${sp.name}</span>
              <span class="badge ${badgeCls}">${stateText}</span>
            </div>
            <div class="control-header muted-copy" style="font-size:0.74rem;">
              <span>Stability: ${Math.round(sp.stabilityPercent)}%</span>
              <span>RMS ${sp.regionRms.toFixed(2)} / ${sp.calmThreshold.toFixed(2)}</span>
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
