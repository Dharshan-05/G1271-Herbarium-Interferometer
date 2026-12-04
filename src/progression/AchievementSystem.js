import { ACHIEVEMENT_CATALOG } from './achievementsCatalog.js';

/**
 * Evaluates and unlocks laboratory achievements based on chamber results,
 * cumulative stars, precision metrics, and settings calibration.
 */
export class AchievementSystem {
  /**
   * @param {import('../core/StateStore.js').StateStore} store
   * @param {import('../core/EventBus.js').EventBus} eventBus
   * @param {import('../persistence/SaveSystem.js').SaveSystem} saveSystem
   */
  constructor(store, eventBus, saveSystem) {
    this.store = store;
    this.eventBus = eventBus;
    this.saveSystem = saveSystem;

    this.unsubs = [
      eventBus.on('progression:updated', ({ result, progress }) =>
        this.evaluateFromWin(result, progress)
      ),
      eventBus.on('audio:calibrated', () => this.unlock('audio_tuner'))
    ];
  }

  evaluateFromWin(result, progress) {
    const completed = progress.completedLevels || {};
    const idsDone = new Set(Object.keys(completed).map(Number));
    const totalStars = Object.values(completed).reduce((s, r) => s + (r.stars || 0), 0);

    if (idsDone.has(1)) this.unlock('first_silence');
    if ([1, 2, 3, 4, 5].every((id) => idsDone.has(id))) this.unlock('fundamentals_done');
    if ([6, 7, 8, 9, 10].every((id) => idsDone.has(id))) this.unlock('intermediate_done');
    if ([11, 12, 13, 14, 15].every((id) => idsDone.has(id))) this.unlock('advanced_done');
    if (idsDone.size >= 20) this.unlock('master_botanist');

    if (result.accuracy >= 93) this.unlock('perfect_cancel');
    if (result.stars >= 3) this.unlock('triple_star');
    if (totalStars >= 30) this.unlock('star_collector_30');
    if (totalStars >= 60) this.unlock('star_collector_60');
    if (result.levelId >= 11 && result.moves <= 6) this.unlock('minimal_moves');
    if (result.timeTaken <= 12) this.unlock('speed_stabilizer');
    if (result.levelId === 13 || result.levelId === 17 || result.levelId === 20) {
      this.unlock('twin_cradle');
    }
    if ((progress.stats?.totalAttempts || 0) >= 15) {
      this.unlock('persistent_scientist');
    }
  }

  /**
   * Unlock an achievement ID if not already earned, persist, and display toast.
   * @param {string} id
   * @returns {boolean} True if newly unlocked
   */
  unlock(id) {
    const { progress, settings } = this.store.get();
    if (progress.achievements[id]) return false;

    const meta = ACHIEVEMENT_CATALOG.find((a) => a.id === id);
    if (!meta) return false;

    const nextProgress = {
      ...progress,
      achievements: {
        ...progress.achievements,
        [id]: Date.now()
      }
    };

    this.store.setProgress(nextProgress);
    this.saveSystem.save(settings, nextProgress);

    this.eventBus.emit('toast:show', {
      title: `Achievement Unlocked: ${meta.title}`,
      message: meta.description,
      tone: 'amber',
      durationMs: 4200
    });
    return true;
  }

  destroy() {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
