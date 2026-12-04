import { DIFFICULTY, SCREENS } from '../config/constants.js';
import { LEVEL_METADATA } from '../levels/levelCatalog.js';
import { getLevelConfig } from '../levels/levels.js';
import { evaluateTotalWave } from '../physics/WaveMath.js';
import { iconLock, iconStar } from '../ui/Icons.js';

/**
 * Level Selection screen featuring all 20 chambers, difficulty filters,
 * star/score indicators, smooth scrolling grid, and chamber preview drawer.
 */
export class LevelSelectScreen {
  constructor({ sceneManager, store, eventBus }) {
    this.sceneManager = sceneManager;
    this.store = store;
    this.eventBus = eventBus;
    this.activeFilter = 'All';
    this.selectedLevelId = 1;
  }

  mount(root) {
    const { progress, currentLevelId } = this.store.get();
    this.selectedLevelId = Math.min(currentLevelId || 1, progress.unlockedLevel);

    this.render(root, true);
  }

  render(root, animate = false) {
    const { progress } = this.store.get();
    const difficulties = ['All', DIFFICULTY.FUNDAMENTAL, DIFFICULTY.INTERMEDIATE, DIFFICULTY.ADVANCED, DIFFICULTY.EXPERT];
    const filtered =
      this.activeFilter === 'All'
        ? LEVEL_METADATA
        : LEVEL_METADATA.filter((lvl) => lvl.difficulty === this.activeFilter);

    const previewLevel =
      LEVEL_METADATA.find((lvl) => lvl.id === this.selectedLevelId) || LEVEL_METADATA[0];
    const previewStats = progress.completedLevels[previewLevel.id];
    const previewUnlocked = previewLevel.id <= progress.unlockedLevel;

    root.innerHTML = `
      <div class="screen-container" style="${animate ? '' : 'animation:none;'}">
        <header class="screen-topbar">
          <div class="screen-topbar-title">
            <button id="btn-back-menu" class="btn btn-sm" type="button">Back to Menu</button>
            <div>
              <h1 class="screen-heading">Interferometer Chambers</h1>
              <p class="muted-copy" style="font-size:0.84rem;">Select a specimen containment chamber to calibrate.</p>
            </div>
          </div>
          <div class="filter-pills" role="tablist" aria-label="Difficulty filter">
            ${difficulties
              .map(
                (diff) => `
              <button
                type="button"
                class="tab-btn ${this.activeFilter === diff ? 'is-active' : ''}"
                data-filter="${diff}"
                role="tab"
                aria-selected="${this.activeFilter === diff}"
              >${diff}</button>`
              )
              .join('')}
          </div>
        </header>

        <div class="level-select-body">
          <div class="level-grid-scroll" tabindex="0" aria-label="Chamber list">
            <div class="level-grid">
              ${filtered
                .map((lvl) => {
                  const isUnlocked = lvl.id <= progress.unlockedLevel;
                  const record = progress.completedLevels[lvl.id];
                  const stars = record?.stars || 0;
                  const isSelected = lvl.id === this.selectedLevelId;
                  const diffBadge = this.getDifficultyBadgeClass(lvl.difficulty);

                  return `
                    <button
                      type="button"
                      class="panel-glass level-card ${isUnlocked ? '' : 'is-locked'} ${isSelected ? 'is-selected' : ''}"
                      data-level-id="${lvl.id}"
                      aria-label="${lvl.code}: ${lvl.name}${isUnlocked ? '' : ' (Locked)'}"
                    >
                      <div class="control-header">
                        <span class="font-mono" style="font-size:0.78rem;color:var(--accent-cyan);">${lvl.code}</span>
                        <span class="badge ${diffBadge}">${lvl.difficulty}</span>
                      </div>
                      <strong style="font-size:0.98rem;">${lvl.name}</strong>
                      <div class="control-header" style="margin-top:auto;">
                        ${
                          isUnlocked
                            ? `<div class="star-row">${[1, 2, 3].map((n) => iconStar(n <= stars, 15)).join('')}</div>`
                            : `<span class="badge">${iconLock(13)} Locked</span>`
                        }
                        <span class="font-mono" style="font-size:0.8rem;color:var(--text-secondary);">
                          ${record ? `${record.bestScore} pts` : isUnlocked ? 'Ready' : '—'}
                        </span>
                      </div>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>

          <aside class="panel-metallic level-preview-drawer" aria-label="Selected Chamber Preview">
            <div class="control-header">
              <span class="font-mono" style="color:var(--accent-cyan);font-size:0.82rem;">${previewLevel.code}</span>
              <span class="badge ${this.getDifficultyBadgeClass(previewLevel.difficulty)}">${previewLevel.difficulty}</span>
            </div>
            <h2 class="screen-heading" style="font-size:1.18rem;">${previewLevel.name}</h2>
            <canvas id="level-preview-canvas" class="level-mini-canvas" width="280" height="120"></canvas>
            <p class="muted-copy" style="font-size:0.86rem;">${previewLevel.summary}</p>
            <div class="hairline-divider"></div>
            <div class="modal-metrics-grid">
              <div class="summary-stat">
                <span class="telemetry-label">Best Score</span>
                <span class="telemetry-value">${previewStats ? previewStats.bestScore : '—'}</span>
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
              ${previewUnlocked ? `Enter ${previewLevel.code}` : 'Locked Chamber'}
            </button>
          </aside>
        </div>
      </div>
    `;

    this.drawMiniPreview(root.querySelector('#level-preview-canvas'), previewLevel.id);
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

  drawMiniPreview(canvas, levelId) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const mid = h * 0.5;
    const cfg = getLevelConfig(levelId);
    const emitters = cfg.emitters.map((em) => ({ ...em, enabled: em.enabled ?? true }));
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(124, 214, 174, 0.2)';
    ctx.beginPath();
    ctx.moveTo(10, mid);
    ctx.lineTo(w - 10, mid);
    ctx.stroke();

    ctx.strokeStyle = '#29F2FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 10; x <= w - 10; x += 2) {
      const domainX = ((x - 10) / (w - 20)) * 100;
      const yVal = evaluateTotalWave(emitters, domainX, 0, cfg.obstacles);
      const y = mid - Math.max(-2.2, Math.min(2.2, yVal)) * 20;
      if (x === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    for (const p of cfg.payloads) {
      const tx = 10 + (p.targetX / 100) * (w - 20);
      ctx.beginPath();
      ctx.arc(tx, mid, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#F5C451';
      ctx.fill();
    }
  }

  bindEvents(root) {
    root.querySelector('#btn-back-menu')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      this.sceneManager.navigate(SCREENS.MAIN_MENU);
    });

    root.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.eventBus.emit('ui:click');
        this.activeFilter = btn.getAttribute('data-filter');
        this.render(root);
      });
    });

    root.querySelectorAll('.level-card').forEach((card) => {
      card.addEventListener('click', () => {
        const levelId = Number(card.getAttribute('data-level-id'));
        const unlocked = levelId <= this.store.get().progress.unlockedLevel;
        this.eventBus.emit('ui:click');
        if (this.selectedLevelId === levelId && unlocked) {
          this.store.patch({ currentLevelId: levelId });
          this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId });
          return;
        }
        this.selectedLevelId = levelId;
        this.render(root);
      });
    });

    root.querySelector('#btn-launch-level')?.addEventListener('click', () => {
      this.eventBus.emit('ui:click');
      const levelId = this.selectedLevelId;
      if (levelId <= this.store.get().progress.unlockedLevel) {
        this.store.patch({ currentLevelId: levelId });
        this.sceneManager.navigate(SCREENS.GAMEPLAY, { levelId });
      }
    });
  }

  unmount() {}
}
