import { PHYSICS_DEFAULTS } from '../config/constants.js';
import { normalizeDegrees } from '../physics/SpatialWaveMath.js';
import { iconEmitter } from '../ui/Icons.js';

const EMITTER_PALETTE = [
  { color: '#29f2ff', variantClass: '', sliderClass: '' },
  { color: '#a855f7', variantClass: 'holo-panel--violet', sliderClass: 'holo-slider--violet' },
  { color: '#2eff96', variantClass: 'holo-panel--emerald', sliderClass: 'holo-slider--emerald' },
  { color: '#fbbf24', variantClass: '', sliderClass: '' }
];

const LETTERS = ['A', 'B', 'C', 'D'];
const PHASE_DELTAS = [-180, -90, 90, 180];

function buildDialTicks(color) {
  let ticks = '';
  for (let d = 0; d < 360; d += 30) {
    const major = d % 90 === 0;
    ticks += `<line x1="42" y1="${major ? 5 : 7}" x2="42" y2="${major ? 12 : 10}" stroke="${color}" stroke-opacity="${major ? 0.8 : 0.35}" stroke-width="${major ? 1.8 : 1}" transform="rotate(${d} 42 42)"/>`;
  }
  return ticks;
}

/**
 * Builds and synchronizes the Right-Column independent Emitter Control Cards
 * (large interactive rotary phase dial + preset phase buttons + smooth amplitude slider + active pill).
 */
export class EmitterControlDeck {
  constructor(container, opts) {
    this.container = container;
    this.opts = opts;
    this.cards = [];
  }

  build(playerEmitters, selectedIndex = 0) {
    this.container.innerHTML = '';
    this.cards = [];

    playerEmitters.forEach((emitter, idx) => {
      const pal = EMITTER_PALETTE[idx % EMITTER_PALETTE.length];
      const letter = LETTERS[idx] || String(idx + 1);
      const maxAmpPct = Math.round((emitter.maxAmplitude ?? 1.5) * 100);
      const ampPct = Math.round(emitter.amplitude * 100);
      const phaseDeg = Math.round(normalizeDegrees(emitter.phaseDeg));
      const isSelected = idx === selectedIndex;

      const card = document.createElement('section');
      card.className = `holo-panel ${pal.variantClass}`;
      card.dataset.emitterIndex = String(idx);

      card.innerHTML = `
        <div class="holo-panel-header">
          <div class="holo-panel-title">
            ${iconEmitter(pal.color, 15)}
            <span>EMITTER ${letter}</span>
          </div>
          ${
            emitter.lockPhase && emitter.lockAmplitude
              ? `<span class="label-meta" style="font-size:0.6rem;color:var(--accent-amber);">LOCKED</span>`
              : `<button type="button" class="step-mini-btn" data-action="power" title="${emitter.enabled ? 'Mute Emitter' : 'Enable Emitter'}" aria-label="Toggle Emitter ${letter} Power">${emitter.enabled ? '●' : '○'}</button>`
          }
        </div>
        <div class="emitter-card-body">
          <div class="emitter-dial-row">
            <div class="phase-dial-wrap ${emitter.lockPhase ? 'is-locked' : ''}" data-role="dial" title="${emitter.lockPhase ? emitter.lockReason || 'Phase Locked' : 'Drag to adjust phase (0°–359°)'}">
              <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
                <circle cx="42" cy="42" r="36" fill="rgba(4,12,24,0.92)" stroke="${pal.color}" stroke-opacity="0.42" stroke-width="2.2"/>
                <circle cx="42" cy="42" r="27" fill="none" stroke="${pal.color}" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="2 4"/>
                ${buildDialTicks(pal.color)}
                <g data-role="needle" transform="rotate(${phaseDeg} 42 42)" style="transition:transform 90ms ease-out;">
                  <line x1="42" y1="42" x2="42" y2="11" stroke="${pal.color}" stroke-width="2.8" stroke-linecap="round"/>
                  <circle cx="42" cy="11" r="4.2" fill="#ffffff" stroke="${pal.color}" stroke-width="2"/>
                </g>
                <circle cx="42" cy="42" r="4.8" fill="${pal.color}"/>
              </svg>
            </div>
            <div class="emitter-phase-readout">
              <span class="label-meta" style="font-size:0.62rem;">Phase</span>
              <span class="emitter-phase-deg" data-role="phase-val">${phaseDeg}°</span>
              <div style="display:flex;gap:4px;">
                <button type="button" class="step-mini-btn" data-action="phase-dec" ${emitter.lockPhase ? 'disabled' : ''} aria-label="Decrease Emitter ${letter} phase">−</button>
                <button type="button" class="step-mini-btn" data-action="phase-inc" ${emitter.lockPhase ? 'disabled' : ''} aria-label="Increase Emitter ${letter} phase">+</button>
              </div>
            </div>
          </div>

          <div class="phase-preset-row">
            ${PHASE_DELTAS.map(
              (delta) =>
                `<button type="button" class="phase-preset-btn" data-phase-delta="${delta}" ${emitter.lockPhase ? 'disabled' : ''}>${delta > 0 ? `+${delta}°` : `${delta}°`}</button>`
            ).join('')}
          </div>

          <div class="emitter-amp-row">
            <div class="emitter-amp-head">
              <span>Amplitude</span>
              <span class="mono" style="font-weight:700;color:var(--text-primary);" data-role="amp-val">${ampPct}%</span>
            </div>
            <input
              type="range"
              class="holo-slider ${pal.sliderClass}"
              data-role="amp-slider"
              min="0"
              max="${maxAmpPct}"
              step="5"
              value="${ampPct}"
              ${emitter.lockAmplitude ? 'disabled' : ''}
              aria-label="Emitter ${letter} Amplitude"
            />
          </div>

          <button type="button" class="emitter-active-pill ${isSelected ? 'is-selected' : ''}" data-action="select">
            <span class="mono" style="color:${pal.color};">(${letter})</span>
            <span data-role="active-label">${emitter.enabled ? (isSelected ? 'Active' : 'Select') : 'Muted'}</span>
          </button>
        </div>
      `;

      this._wireCardEvents(card, idx);
      this.container.appendChild(card);

      this.cards.push({
        card,
        needle: card.querySelector('[data-role="needle"]'),
        phaseVal: card.querySelector('[data-role="phase-val"]'),
        presets: [...card.querySelectorAll('[data-preset-deg]')],
        ampVal: card.querySelector('[data-role="amp-val"]'),
        ampSlider: card.querySelector('[data-role="amp-slider"]'),
        activeBtn: card.querySelector('[data-action="select"]'),
        activeLabel: card.querySelector('[data-role="active-label"]'),
        powerBtn: card.querySelector('[data-action="power"]')
      });
    });
  }

  _wireCardEvents(card, idx) {
    const dial = card.querySelector('[data-role="dial"]');
    const ampSlider = card.querySelector('[data-role="amp-slider"]');
    const phaseDec = card.querySelector('[data-action="phase-dec"]');
    const phaseInc = card.querySelector('[data-action="phase-inc"]');
    const selectBtn = card.querySelector('[data-action="select"]');
    const powerBtn = card.querySelector('[data-action="power"]');

    const getStep = () => (this.opts.getFineStep?.() ? 1 : PHYSICS_DEFAULTS.phaseStepDeg);

    selectBtn?.addEventListener('click', () => {
      this.opts.onSelectEmitter(idx);
    });

    powerBtn?.addEventListener('click', () => {
      this.opts.onToggleEmitter(idx);
    });

    phaseDec?.addEventListener('click', () => {
      this.opts.onAdjustPhaseDelta(idx, -getStep());
    });

    phaseInc?.addEventListener('click', () => {
      this.opts.onAdjustPhaseDelta(idx, getStep());
    });

    card.querySelectorAll('[data-phase-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.opts.onSelectEmitter(idx);
        this.opts.onAdjustPhaseDelta(idx, Number(btn.dataset.phaseDelta));
      });
    });

    ampSlider?.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.opts.onSetAmplitude(idx, val);
    });

    ampSlider?.addEventListener('change', () => {
      this.opts.onCommitGesture();
    });

    let dragging = false;
    const updateDialFromPointer = (clientX, clientY) => {
      const rect = dial.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const rad = Math.atan2(clientX - cx, -(clientY - cy));
      const deg = normalizeDegrees((rad * 180) / Math.PI);
      const step = getStep();
      const snapped = normalizeDegrees(Math.round(deg / step) * step);
      this.opts.onSetPhase(idx, snapped);
    };

    dial?.addEventListener('pointerdown', (e) => {
      if (dial.classList.contains('is-locked')) return;
      dragging = true;
      dial.setPointerCapture?.(e.pointerId);
      this.opts.onSelectEmitter(idx);
      updateDialFromPointer(e.clientX, e.clientY);
    });

    dial?.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateDialFromPointer(e.clientX, e.clientY);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      this.opts.onCommitGesture();
    };
    dial?.addEventListener('pointerup', endDrag);
    dial?.addEventListener('pointercancel', endDrag);
  }

  sync(playerEmitters, selectedIndex = 0) {
    playerEmitters.forEach((emitter, idx) => {
      const refs = this.cards[idx];
      if (!refs) return;
      const deg = Math.round(normalizeDegrees(emitter.phaseDeg));
      const ampPct = Math.round(emitter.amplitude * 100);
      const isSelected = idx === selectedIndex;

      refs.needle?.setAttribute('transform', `rotate(${deg} 42 42)`);
      if (refs.phaseVal) refs.phaseVal.textContent = `${deg}°`;
      if (refs.ampVal) refs.ampVal.textContent = `${ampPct}%`;
      if (refs.ampSlider && Number(refs.ampSlider.value) !== ampPct) {
        refs.ampSlider.value = String(ampPct);
      }
      if (refs.activeBtn) {
        refs.activeBtn.classList.toggle('is-selected', isSelected);
      }
      if (refs.activeLabel) {
        refs.activeLabel.textContent = emitter.enabled ? (isSelected ? 'Active' : 'Select') : 'Muted';
      }
      if (refs.powerBtn) {
        refs.powerBtn.textContent = emitter.enabled ? '●' : '○';
      }
    });
  }
}
