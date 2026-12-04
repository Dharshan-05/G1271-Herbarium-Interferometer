import { GAME_META } from '../config/constants.js';

/**
 * Manages chamber progression, unlocking subsequent chambers,
 * updating personal best scores/times/stars, and persisting state.
 */
export class ProgressionManager {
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
      eventBus.on('sim:started', () => this.recordAttempt()),
      eventBus.on('sim:won', (result) => this.recordWin(result)),
      eventBus.on('settings:changed', () => this.persist()),
      eventBus.on('progress:reset', () => this.handleReset())
    ];
  }

  recordAttempt() {
    const { progress } = this.store.get();
    const nextProgress = {
      ...progress,
      stats: {
        ...progress.stats,
        totalAttempts: (progress.stats.totalAttempts || 0) + 1
      }
    };
    this.store.setProgress(nextProgress);
    this.persist();
  }

  recordWin(result) {
    const { levelId, score, stars, timeTaken, accuracy, moves } = result;
    const { progress } = this.store.get();
    const prev = progress.completedLevels[levelId];

    const updatedRecord = {
      stars: Math.max(prev?.stars || 0, stars),
      bestScore: Math.max(prev?.bestScore || 0, score),
      bestTime: prev ? Math.min(prev.bestTime, timeTaken) : timeTaken,
      accuracy: Math.max(prev?.accuracy || 0, accuracy)
    };

    const nextUnlocked = Math.min(
      GAME_META.totalLevels,
      Math.max(progress.unlockedLevel, levelId + 1)
    );

    const nextProgress = {
      ...progress,
      unlockedLevel: nextUnlocked,
      completedLevels: {
        ...progress.completedLevels,
        [levelId]: updatedRecord
      },
      stats: {
        ...progress.stats,
        totalWins: (progress.stats.totalWins || 0) + 1,
        perfectCancels: (progress.stats.perfectCancels || 0) + (accuracy >= 97 ? 1 : 0),
        totalMovesUsed: (progress.stats.totalMovesUsed || 0) + (moves || 0)
      }
    };

    this.store.setProgress(nextProgress);
    this.persist();
    this.eventBus.emit('progression:updated', { result, progress: nextProgress });
  }

  handleReset() {
    const { settings } = this.store.get();
    const freshProgress = this.saveSystem.resetProgressOnly(settings);
    this.store.setProgress(freshProgress);
    this.store.patch({ currentLevelId: 1 });
  }

  persist() {
    const { settings, progress } = this.store.get();
    this.saveSystem.save(settings, progress);
  }

  destroy() {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }
}
