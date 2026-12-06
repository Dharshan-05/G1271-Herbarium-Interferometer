import { GAME_META, SCREENS } from '../config/constants.js';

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
      eventBus.on('sim:started', ({ levelId } = {}) => this.recordAttempt(levelId)),
      eventBus.on('sim:won', (result) => this.recordWin(result)),
      eventBus.on('scene:navigated', ({ screenId, params } = {}) => this.recordNavigation(screenId, params)),
      eventBus.on('settings:changed', () => this.persist()),
      eventBus.on('progress:reset', () => this.handleReset())
    ];
  }

  recordNavigation(screenId, params = {}) {
    const restorableScreens = new Set([
      SCREENS.MAIN_MENU,
      SCREENS.LEVEL_SELECT,
      SCREENS.CHAMBER_INTRO,
      SCREENS.GAMEPLAY,
      SCREENS.CAMPAIGN_COMPLETE
    ]);
    if (!restorableScreens.has(screenId)) return;

    const { progress, currentLevelId } = this.store.get();
    const resolvedLevel = params.levelId || currentLevelId || progress.currentLevelId || 1;
    const clampedLevel = Math.max(1, Math.min(progress.unlockedLevel || 1, resolvedLevel));

    const nextProgress = {
      ...progress,
      currentLevelId: clampedLevel,
      lastScreen: screenId
    };
    this.store.setProgress(nextProgress);
    this.persist();
  }

  recordAttempt(levelId = null) {
    const { progress, currentLevelId } = this.store.get();
    const activeLevel = Math.max(1, Math.min(progress.unlockedLevel || 1, levelId || currentLevelId || progress.currentLevelId || 1));
    const nextProgress = {
      ...progress,
      currentLevelId: activeLevel,
      lastScreen: SCREENS.GAMEPLAY,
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
      currentLevelId: Math.max(progress.currentLevelId || 1, levelId),
      campaignCompleted: Boolean(progress.campaignCompleted || levelId >= GAME_META.totalLevels),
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
