import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';

/**
 * Right-panel Emitter Control Deck matching the reference layout:
 * Renders independent simultaneous controls (Phase slider, Amplitude slider,
 * numerical readouts, status, and optional Frequency/Position/Toggle) for every
 * emitter (Emitter A, Emitter B, ...) plus a dedicated Target Zone RMS panel.
 */
export class EmitterControlDeck {
  constructor({ tabsEl, bodyEl, getSim, getSelectedIndex, onSelectIndex }) {
    this.tabsEl = tabsEl;
    this.bodyEl = bodyEl;
    this.getSim = getSim;
    this.getSelectedIndex = getSelectedIndex;
    this.onSelectIndex = onSelectIndex;
  }

  render() {
    const sim = this.getSim();
    if (!sim) return;

    const playerEmitters = sim.getPlayerEmitters();
    const selectedIdx = Math.min(this.getSelectedIndex(), Math.max(0, playerEmitters.length - 1));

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

    if (playerEmitters.length === 0) {
      this.bodyEl.innerHTML = `<p class="muted-copy">No tunable emitters in this chamber.</p>`;
      return;
    }

    this.bodyEl.innerHTML = `
      ${playerEmitters
        .map((emitter, idx) => this.renderEmitterCard(emitter, idx, idx === selectedIdx))
        .join('')}
      <div id="payload-telemetry-list" class="control-card" aria-label="Target Zone Telemetry"></div>
    `;

    this.bindAllEmitterEvents(playerEmitters);
    playerEmitters.forEach((em, idx) => this.syncEmitterCard(em, idx));
    this.updateDynamicReadouts();
  }

  renderEmitterCard(emitter, idx, isSelected) {
    const ampPct = Math.round(emitter.amplitude * 100);
    const hasLocked = emitter.lockPhase || emitter.lockAmplitude;

    return `
      <section
        class="control-card"
        data-emitter-panel="${idx}"
        style="border-color:${isSelected ? 'var(--border-metallic-bright)' : 'rgba(124,214,174,0.16)'};"
      >
        <div class="control-header">
          <button
            type="button"
            class="section-heading"
            data-focus-emitter="${idx}"
            style="text-align:left;"
          >${emitter.label}</button>
          <span class="badge ${emitter.enabled ? 'badge-neon' : ''}" data-status-readout="${idx}">
            ${emitter.enabled ? 'Active' : 'Standby'} · (${emitter.x.toFixed(0)}, ${(emitter.y ?? 50).toFixed(0)})
          </span>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.35rem;">
          <div class="control-header">
            <span class="telemetry-label">Phase (φ)</span>
            <span
              ${isSelected ? 'id="readout-phase"' : ''}
              data-phase-readout="${idx}"
              class="badge ${emitter.lockPhase ? 'badge-amber' : 'badge-cyan'}"
            >${emitter.lockPhase ? `Locked (${emitter.phaseDeg}°)` : `${emitter.phaseDeg}°`}</span>
          </div>
          <input
            ${isSelected ? 'id="slider-phase"' : ''}
            data-phase-slider="${idx}"
            class="input-range"
            type="range"
            min="0"
            max="355"
            step="${PHYSICS_DEFAULTS.phaseStepDeg}"
            value="${emitter.phaseDeg}"
            ${emitter.lockPhase ? 'disabled' : ''}
            aria-label="${emitter.label} phase offset degrees"
          />
          <div class="step-buttons">
            <button class="btn btn-sm" data-em-idx="${idx}" data-phase-delta="-15" type="button" ${emitter.lockPhase ? 'disabled' : ''}>-15°</button>
            <button class="btn btn-sm" data-em-idx="${idx}" data-phase-delta="-5" type="button" ${emitter.lockPhase ? 'disabled' : ''}>-5°</button>
            <button class="btn btn-sm" data-em-idx="${idx}" data-phase-delta="5" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+5°</button>
            <button class="btn btn-sm btn-cyan" data-em-idx="${idx}" data-phase-delta="180" type="button" ${emitter.lockPhase ? 'disabled' : ''}>+180°</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.35rem;">
          <div class="control-header">
            <span class="telemetry-label">Amplitude</span>
            <span
              ${isSelected ? 'id="readout-amp"' : ''}
              data-amp-readout="${idx}"
              class="badge ${emitter.lockAmplitude ? 'badge-amber' : 'badge-neon'}"
            >${emitter.lockAmplitude ? `Locked (${ampPct}%)` : `${ampPct}%`}</span>
          </div>
          <input
            ${isSelected ? 'id="slider-amp"' : ''}
            data-amp-slider="${idx}"
            class="input-range"
            type="range"
            min="${emitter.minAmplitude}"
            max="${emitter.maxAmplitude}"
            step="${PHYSICS_DEFAULTS.ampStep}"
            value="${emitter.amplitude}"
            ${emitter.lockAmplitude ? 'disabled' : ''}
            aria-label="${emitter.label} amplitude"
          />
          <div class="step-buttons">
            <button class="btn btn-sm" data-em-idx="${idx}" data-amp-delta="-0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-25%</button>
            <button class="btn btn-sm" data-em-idx="${idx}" data-amp-delta="-0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>-5%</button>
            <button class="btn btn-sm" data-em-idx="${idx}" data-amp-delta="0.05" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+5%</button>
            <button class="btn btn-sm" data-em-idx="${idx}" data-amp-delta="0.25" type="button" ${emitter.lockAmplitude ? 'disabled' : ''}>+25%</button>
          </div>
        </div>

        ${
          !emitter.lockFrequency
            ? `
          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div class="control-header">
              <span class="telemetry-label">Frequency (k)</span>
              <span data-freq-readout="${idx}" class="font-mono">${emitter.k.toFixed(2)}</span>
            </div>
            <input data-freq-slider="${idx}" class="input-range" type="range" min="${emitter.minK}" max="${emitter.maxK}" step="0.01" value="${emitter.k}" aria-label="${emitter.label} frequency k" />
          </div>
        `
            : ''
        }

        ${
          !emitter.lockPosition
            ? `
          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div class="control-header">
              <span class="telemetry-label">Position (X, Y)</span>
              <span data-pos-readout="${idx}" class="font-mono">${emitter.x.toFixed(0)}, ${emitter.y.toFixed(0)}</span>
            </div>
            <input data-posx-slider="${idx}" class="input-range" type="range" min="${emitter.minX}" max="${emitter.maxX}" step="1" value="${emitter.x}" aria-label="${emitter.label} X position" />
            <input data-posy-slider="${idx}" class="input-range" type="range" min="${emitter.minY}" max="${emitter.maxY}" step="1" value="${emitter.y}" aria-label="${emitter.label} Y position" />
          </div>
        `
            : ''
        }

        ${
          emitter.allowToggle
            ? `
          <div class="control-header">
            <span class="telemetry-label">Emitter Power</span>
            <button data-toggle-emitter="${idx}" class="btn btn-sm ${emitter.enabled ? 'btn-primary' : ''}" type="button">
              ${emitter.enabled ? 'Active' : 'Standby'}
            </button>
          </div>
        `
            : ''
        }

        ${hasLocked ? `<div class="muted-copy" style="font-size:0.72rem;">ℹ ${emitter.lockReason}</div>` : ''}
      </section>
    `;
  }

  bindAllEmitterEvents(playerEmitters) {
    const sim = this.getSim();

    this.bodyEl.querySelectorAll('[data-focus-emitter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-focus-emitter'));
        if (idx !== this.getSelectedIndex()) this.onSelectIndex(idx);
      });
    });

    playerEmitters.forEach((emitter, idx) => {
      const phaseSlider = this.bodyEl.querySelector(`[data-phase-slider="${idx}"]`);
      const ampSlider = this.bodyEl.querySelector(`[data-amp-slider="${idx}"]`);
      const freqSlider = this.bodyEl.querySelector(`[data-freq-slider="${idx}"]`);
      const posXSlider = this.bodyEl.querySelector(`[data-posx-slider="${idx}"]`);
      const posYSlider = this.bodyEl.querySelector(`[data-posy-slider="${idx}"]`);

      phaseSlider?.addEventListener('input', () => {
        sim.adjustEmitter(idx, 'phase', Number(phaseSlider.value));
        this.syncEmitterCard(emitter, idx);
      });
      phaseSlider?.addEventListener('change', () => sim.commitGesture());

      ampSlider?.addEventListener('input', () => {
        sim.adjustEmitter(idx, 'amplitude', Number(ampSlider.value));
        this.syncEmitterCard(emitter, idx);
      });
      ampSlider?.addEventListener('change', () => sim.commitGesture());

      freqSlider?.addEventListener('input', () => {
        sim.adjustEmitter(idx, 'frequency', Number(freqSlider.value));
        this.syncEmitterCard(emitter, idx);
      });
      freqSlider?.addEventListener('change', () => sim.commitGesture());

      posXSlider?.addEventListener('input', () => {
        sim.adjustEmitter(idx, 'position', Number(posXSlider.value), emitter.y);
        this.syncEmitterCard(emitter, idx);
      });
      posXSlider?.addEventListener('change', () => sim.commitGesture());

      posYSlider?.addEventListener('input', () => {
        sim.adjustEmitter(idx, 'position', emitter.x, Number(posYSlider.value));
        this.syncEmitterCard(emitter, idx);
      });
      posYSlider?.addEventListener('change', () => sim.commitGesture());

      this.bodyEl.querySelector(`[data-toggle-emitter="${idx}"]`)?.addEventListener('click', () => {
        sim.adjustEmitter(idx, 'toggle', !emitter.enabled);
        sim.commitGesture();
        this.render();
      });
    });

    this.bodyEl.querySelectorAll('[data-phase-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-em-idx'));
        const delta = Number(btn.getAttribute('data-phase-delta'));
        const em = playerEmitters[idx];
        if (!em) return;
        sim.adjustEmitter(idx, 'phase', normalizeDegrees(em.phaseDeg + delta));
        sim.commitGesture();
        this.syncEmitterCard(em, idx);
      });
    });

    this.bodyEl.querySelectorAll('[data-amp-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-em-idx'));
        const delta = Number(btn.getAttribute('data-amp-delta'));
        const em = playerEmitters[idx];
        if (!em) return;
        sim.adjustEmitter(idx, 'amplitude', em.amplitude + delta);
        sim.commitGesture();
        this.syncEmitterCard(em, idx);
      });
    });
  }

  syncWidgets(emitter) {
    const sim = this.getSim();
    if (!sim || !emitter) return;
    const idx = sim.getPlayerEmitters().indexOf(emitter);
    if (idx >= 0) this.syncEmitterCard(emitter, idx);
  }

  syncEmitterCard(emitter, idx) {
    const phaseSlider = this.bodyEl.querySelector(`[data-phase-slider="${idx}"]`);
    const phaseBadge = this.bodyEl.querySelector(`[data-phase-readout="${idx}"]`);
    const ampSlider = this.bodyEl.querySelector(`[data-amp-slider="${idx}"]`);
    const ampBadge = this.bodyEl.querySelector(`[data-amp-readout="${idx}"]`);
    const freqSlider = this.bodyEl.querySelector(`[data-freq-slider="${idx}"]`);
    const freqReadout = this.bodyEl.querySelector(`[data-freq-readout="${idx}"]`);
    const posXSlider = this.bodyEl.querySelector(`[data-posx-slider="${idx}"]`);
    const posYSlider = this.bodyEl.querySelector(`[data-posy-slider="${idx}"]`);
    const posReadout = this.bodyEl.querySelector(`[data-pos-readout="${idx}"]`);

    if (phaseSlider) phaseSlider.value = String(emitter.phaseDeg);
    if (phaseBadge && !emitter.lockPhase) phaseBadge.textContent = `${emitter.phaseDeg}°`;
    if (ampSlider) ampSlider.value = String(emitter.amplitude);
    if (ampBadge && !emitter.lockAmplitude) ampBadge.textContent = `${Math.round(emitter.amplitude * 100)}%`;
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

    listEl.innerHTML = `
      <div class="control-header">
        <span class="section-heading">Target Zone</span>
        <span class="telemetry-label">${sim.specimens.length > 1 ? `${sim.specimens.length} Specimens` : sim.specimens[0]?.name || 'Specimen'}</span>
      </div>
      ${sim.specimens
        .map((sp) => {
          const lockPct = Math.round(sp.getLockRatio() * 100);
          const stateText = sp.isLocked
            ? 'Locked'
            : sp.inTargetZone && sp.isCalm
            ? `Stabilizing ${lockPct}%`
            : sp.isCalm
            ? 'Stable'
            : 'Unstable';
          const badgeCls = sp.isLocked
            ? 'badge-neon'
            : sp.inTargetZone && sp.isCalm
            ? 'badge-cyan'
            : sp.isCalm
            ? 'badge-neon'
            : 'badge-coral';

          return `
            <div style="display:flex;flex-direction:column;gap:0.25rem;">
              <div class="control-header">
                <span style="font-size:0.78rem;font-weight:600;">${sp.name}</span>
                <span class="badge ${badgeCls}">${stateText}</span>
              </div>
              <div class="control-header muted-copy" style="font-size:0.73rem;">
                <span>Stability: ${Math.round(sp.stabilityPercent)}%</span>
                <span>Current RMS: ${sp.regionRms.toFixed(2)} / Req ≤ ${sp.calmThreshold.toFixed(2)}</span>
              </div>
              <div style="height:6px;border-radius:999px;background:rgba(124,214,174,0.14);overflow:hidden;">
                <div style="height:100%;width:${lockPct}%;background:linear-gradient(90deg,var(--accent-cyan),var(--accent-neon));"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    `;
  }

  destroy() {}
}
