import { DIFFICULTY, SCREENS } from '../config/constants.js';
import { renderLevelCard } from '../components/LevelCard.js';
import { LEVEL_METADATA } from '../levels/levelCatalog.js';
import { getLevelConfig } from '../levels/levels.js';
import { evaluateTotalSpatialWave } from '../physics/SpatialWaveMath.js';

const SECTIONS = [
  { id: 'All', label: 'All', range: [1, 20] },
  { id: 'Section 1', label: 'I. Foundation', range: [1, 4] },
  { id: 'Section 2', label: 'II. Calibration', range: [5, 8] },
  { id: 'Section 3', label: 'III. Interference', range: [9, 12] },
  { id: 'Section 4', label: 'IV. Spatial', range: [13, 16] },
  { id: 'Section 5', label: 'V. Quantum', range: [17, 20] }
];

/**
 * SCREEN 02 — Level Selection across 5 difficulty sections and 20 metallic cards.
 */
export class LevelSelectScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.activeSection = 'All';
    this.selectedLevelId = 1;
  }

  mount(root) {
    const { progress, currentLevelId } = this.store.get();
    this.selectedLevelId = Math.min(currentLevelId || 1, progress.unlockedLevel);
    this.render(root, true);
  }

  render(root, animate = false) {
    const { progress } = this.store.get();
    const activeSecObj = SECTIONS.find((s) => s.id === this.activeSection) || SECTIONS[0];
    const [minId, maxId] = activeSecObj.range;
    const filtered = LEVEL_METADATA.filter((lvl) => lvl.id >= minId && lvl.id <= maxId);

    const previewMeta =
      LEVEL_METADATA.find((lvl) => lvl.id === this.selectedLevelId) || LEVEL_METADATA[0];
    const previewCfg = getLevelConfig(previewMeta.id);
    const previewSpec = (previewCfg.specimens || previewCfg.payloads || [])[0] || {};
    const previewStats = progress.completedLevels[previewMeta.id];
    const previewUnlocked = previewMeta.id <= progress.unlockedLevel;

    root.innerHTML = `
      <div class="screen-container" style="${animate ? '' : 'animation:none;'}">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-back-menu" class="btn btn-sm" type="button">← Back</button>
            <div>
              <h1 class="screen-heading">LEVEL SELECT</h1>
              <p class="muted-copy" style="font-size:0.82rem;">Five Research Sectors · 20 Botanical Chambers</p>
            </div>
          </div>
          <div class="filter-pills" role="tablist" aria-label="Difficulty sections">
            ${SECTIONS.map(
              (sec) => `
              <button
                type="button"
                class="tab-btn ${this.activeSection === sec.id ? 'is-active' : ''}"
                data-section="${sec.id}"
                role="tab"
                aria-selected="${this.activeSection === sec.id}"
              >${sec.label}</button>`
            ).join('')}
          </div>
        </header>

        <div class="level-select-body">
          <section class="panel-glass level-grid-panel bracketed" aria-label="Chamber Grid">
            <div class="level-grid-5x4">
              ${filtered
                .map((lvl) => {
                  const isUnlocked = lvl.id <= progress.unlockedLevel;
                  const record = progress.completedLevels[lvl.id];
                  return renderLevelCard({
                    lvl,
                    isUnlocked,
                    isSelected: lvl.id === this.selectedLevelId,
                    stars: record?.stars || 0,
                    completed: Boolean(record)
                  });
                })
                .join('')}
            </div>
          </section>

          <aside class="panel-metallic level-preview-drawer bracketed" aria-label="Selected Chamber Preview">
            <div class="control-header">
              <span class="font-mono" style="color:var(--accent-cyan);font-size:0.84rem;">LEVEL ${previewMeta.id}</span>
              <span class="badge ${this.getDifficultyBadgeClass(previewMeta.difficulty)}">${previewMeta.difficulty}</span>
            </div>
            <h2 class="screen-heading" style="font-size:1.15rem;">${previewMeta.name}</h2>
            <div class="control-header">
              <span class="telemetry-label">Specimen</span>
              <span class="badge badge-neon">${previewSpec.name || 'Fern Spore'}</span>
            </div>
            <canvas id="level-preview-canvas" class="level-mini-canvas" width="320" height="170"></canvas>
            <p class="muted-copy" style="font-size:0.84rem;"><strong>Objective:</strong> ${previewCfg.summary}</p>
            <div class="hairline-divider"></div>
            <div class="modal-metrics-grid">
              <div class="summary-stat">
                <span class="telemetry-label">Best Score</span>
                <span class="telemetry-value">${previewStats ? previewStats.bestScore.toLocaleString() : '—'}</span>
              </div>
              <div class="summary-stat">
                <span class="telemetry-label">Best Time</span>
                <span class="telemetry-value">${previewStats ? `${previewStats.bestTime.toFixed(1)}s` : '—'}</span>
              </div>
            </div>
            <button
              id="btn-launch-level"
              type="button"
              class="btn btn-primary"
              ${previewUnlocked ? '' : 'disabled'}
            >
              ${previewUnlocked ? '▶ PLAY LEVEL' : 'Locked Chamber'}
            </button>
          </aside>
        </div>
      </div>
    `;

    this.drawSpatialMiniPreview(root.querySelector('#level-preview-canvas'), previewCfg);
    this.bindEvents(root);
  }

  getDifficultyBadgeClass(difficulty) {
    switch (difficulty) {
      case DIFFICULTY.FUNDAMENTAL:
        return 'badge-neon';
      case DIFFICULTY.INTERMEDIATE:
        return 'badge-cyan';
      case DIFFICULTY.ADVANCED:
        return 'badge-amber';
      case DIFFICULTY.EXPERT:
        return 'badge-coral';
      default:
        return '';
    }
  }

  drawSpatialMiniPreview(canvas, cfg) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const emitters = (cfg.emitters || []).map((em) => ({ ...em, enabled: em.enabled ?? true }));
    const gw = 64;
    const gh = 36;
    const cellW = w / gw;
    const cellH = h / gh;

    for (let gy = 0; gy < gh; gy += 1) {
      const dy = ((gy + 0.5) / gh) * 100;
      for (let gx = 0; gx < gw; gx += 1) {
        const dx = ((gx + 0.5) / gw) * 100;
        const val = evaluateTotalSpatialWave(emitters, dx, dy, 0, cfg.obstacles || []);
        const mag = Math.min(1, Math.abs(val) / 1.5);
        ctx.fillStyle =
          val >= 0
            ? `rgba(0, 229, 255, ${0.08 + mag * 0.42})`
            : `rgba(155, 67, 255, ${0.08 + mag * 0.42})`;
        ctx.fillRect(gx * cellW, gy * cellH, cellW + 1, cellH + 1);
      }
    }

    for (const em of emitters) {
      const px = (em.x / 100) * w;
      const py = ((em.y ?? 50) / 100) * h;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = em.isDisturbance ? '#FF365D' : '#00E5FF';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const specs = cfg.specimens || cfg.payloads || [];
    for (const sp of specs) {
      const tx = ((sp.targetX ?? 50) / 100) * w;
      const ty = ((sp.targetY ?? 50) / 100) * h;
      ctx.beginPath();
      ctx.arc(tx, ty, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#00FF85';
      ctx.fill();
    }
  }

  bindEvents(root) {
    root.querySelector('#btn-back-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelectorAll('[data-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.eventBus.emit('ui:click');
        this.activeSection = btn.getAttribute('data-section');
        this.render(root, false);
      });
    });

    root.querySelectorAll('.level-card').forEach((card) => {
      card.addEventListener('click', () => {
        const levelId = Number(card.getAttribute('data-level-id'));
        const unlocked = levelId <= this.store.get().progress.unlockedLevel;
        this.eventBus.emit('ui:click');
        if (this.selectedLevelId === levelId && unlocked) {
          this.store.patch({ currentLevelId: levelId });
          this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId });
          return;
        }
        this.selectedLevelId = levelId;
        this.render(root, false);
      });
    });

    root.querySelector('#btn-launch-level')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      const levelId = this.selectedLevelId;
      if (levelId <= this.store.get().progress.unlockedLevel) {
        this.store.patch({ currentLevelId: levelId });
        this.sceneManager.navigate(SCREENS.CHAMBER_INTRO, { levelId });
      }
    });
  }

  unmount() {}
}
