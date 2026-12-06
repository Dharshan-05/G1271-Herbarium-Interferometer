import { DEFAULT_SETTINGS, OVERLAYS, SCREENS } from '../config/constants.js';

/**
 * Centralized reactive application state store keeping UI navigation,
 * persistent player progression, and live gameplay status cleanly separated.
 */
export class StateStore {
  /**
   * @param {import('./EventBus.js').EventBus} eventBus
   */
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.state = {
      activeScreen: SCREENS.MAIN_MENU,
      activeOverlay: OVERLAYS.NONE,
      currentLevelId: 1,
      selectedEmitterIndex: 0,
      lastResult: null,
      failureReason: null,
      settings: { ...DEFAULT_SETTINGS },
      progress: {
        unlockedLevel: 1,
        currentLevelId: 1,
        lastScreen: SCREENS.MAIN_MENU,
        campaignCompleted: false,
        completedLevels: {}, // { [levelId]: { stars, bestScore, bestTime, accuracy } }
        achievements: {}, // { [achievementId]: unlockedTimestamp }
        stats: {
          totalAttempts: 0,
          totalWins: 0,
          perfectCancels: 0,
          totalMovesUsed: 0
        }
      }
    };
  }

  /**
   * Get read-only snapshot reference of current state.
   */
  get() {
    return this.state;
  }

  /**
   * Update top-level or nested state cleanly and emit change notification.
   * @param {Partial<typeof this.state>} patch
   */
  patch(patch) {
    this.state = { ...this.state, ...patch };
    this.eventBus.emit('state:changed', this.state);
  }

  /**
   * Update user settings and broadcast update.
   * @param {Partial<typeof DEFAULT_SETTINGS>} settingsPatch
   */
  updateSettings(settingsPatch) {
    this.state = {
      ...this.state,
      settings: { ...this.state.settings, ...settingsPatch }
    };
    this.eventBus.emit('settings:changed', this.state.settings);
    this.eventBus.emit('state:changed', this.state);
  }

  /**
   * Replace progression payload (e.g., on load or reset).
   * @param {object} progress
   */
  setProgress(progress) {
    this.state = {
      ...this.state,
      currentLevelId: progress.currentLevelId ?? this.state.currentLevelId ?? 1,
      progress: {
        unlockedLevel: progress.unlockedLevel ?? 1,
        currentLevelId: progress.currentLevelId ?? 1,
        lastScreen: progress.lastScreen ?? SCREENS.MAIN_MENU,
        campaignCompleted: Boolean(progress.campaignCompleted),
        completedLevels: { ...(progress.completedLevels || {}) },
        achievements: { ...(progress.achievements || {}) },
        stats: {
          totalAttempts: progress.stats?.totalAttempts ?? 0,
          totalWins: progress.stats?.totalWins ?? 0,
          perfectCancels: progress.stats?.perfectCancels ?? 0,
          totalMovesUsed: progress.stats?.totalMovesUsed ?? 0
        }
      }
    };
    this.eventBus.emit('progress:changed', this.state.progress);
    this.eventBus.emit('state:changed', this.state);
  }

  /**
   * Compute aggregate progression metrics for Main Menu & Level Select summaries.
   */
  getSummary() {
    const entries = Object.values(this.state.progress.completedLevels);
    const totalStars = entries.reduce((sum, item) => sum + (item.stars || 0), 0);
    const totalScore = entries.reduce((sum, item) => sum + (item.bestScore || 0), 0);
    const completedCount = entries.length;
    const unlockedAchievements = Object.keys(this.state.progress.achievements).length;
    return {
      completedCount,
      totalStars,
      maxStars: 60,
      totalScore,
      unlockedLevel: this.state.progress.unlockedLevel,
      unlockedAchievements
    };
  }
}
