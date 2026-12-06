import {
  DEFAULT_SETTINGS,
  GAME_META,
  GRAPHICS_QUALITY,
  SCREENS,
  STORAGE_CONFIG
} from '../config/constants.js';

/**
 * Versioned localStorage save manager with strict schema validation
 * and graceful recovery from missing, malformed, or tampered save payloads.
 */
export class SaveSystem {
  /**
   * @param {Storage} [storage] Optional storage backend (defaults to window.localStorage)
   */
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
    this.key = STORAGE_CONFIG.storageKey;
  }

  /**
   * Create a clean default save payload.
   */
  createDefaultSave() {
    return {
      schemaVersion: STORAGE_CONFIG.schemaVersion,
      settings: { ...DEFAULT_SETTINGS },
      progress: {
        unlockedLevel: 1,
        currentLevelId: 1,
        lastScreen: SCREENS.MAIN_MENU,
        campaignCompleted: false,
        completedLevels: {},
        achievements: {},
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
   * Sanitize and validate any parsed save object against schema v1.
   * @param {*} raw
   */
  sanitize(raw) {
    const fallback = this.createDefaultSave();
    if (!raw || typeof raw !== 'object') return fallback;

    const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const clamp01 = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : def);
    const validQuality = Object.values(GRAPHICS_QUALITY).includes(s.graphicsQuality)
      ? s.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality;

    const settings = {
      masterVolume: clamp01(s.masterVolume, DEFAULT_SETTINGS.masterVolume),
      musicVolume: clamp01(s.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clamp01(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      muted: Boolean(s.muted),
      graphicsQuality: validQuality,
      reducedMotion: Boolean(s.reducedMotion),
      fineStepMode: Boolean(s.fineStepMode),
      showControlHints: s.showControlHints !== undefined ? Boolean(s.showControlHints) : true
    };

    const p = raw.progress && typeof raw.progress === 'object' ? raw.progress : {};

    const completedLevels = {};
    let maxCompletedId = 0;
    if (p.completedLevels && typeof p.completedLevels === 'object') {
      for (const [idStr, rec] of Object.entries(p.completedLevels)) {
        const id = Number(idStr);
        if (!Number.isInteger(id) || id < 1 || id > GAME_META.totalLevels) continue;
        if (!rec || typeof rec !== 'object') continue;
        if (id > maxCompletedId) maxCompletedId = id;
        completedLevels[id] = {
          stars: typeof rec.stars === 'number' ? Math.max(1, Math.min(3, Math.round(rec.stars))) : 1,
          bestScore: typeof rec.bestScore === 'number' && Number.isFinite(rec.bestScore) ? Math.max(0, Math.round(rec.bestScore)) : 0,
          bestTime: typeof rec.bestTime === 'number' && Number.isFinite(rec.bestTime) ? Math.max(0, rec.bestTime) : 0,
          accuracy: typeof rec.accuracy === 'number' && Number.isFinite(rec.accuracy) ? Math.max(0, Math.min(100, rec.accuracy)) : 0
        };
      }
    }

    const rawUnlocked =
      typeof p.unlockedLevel === 'number' && Number.isInteger(p.unlockedLevel)
        ? Math.max(1, Math.min(GAME_META.totalLevels, p.unlockedLevel))
        : 1;
    const unlockedLevel = Math.min(GAME_META.totalLevels, Math.max(rawUnlocked, maxCompletedId > 0 ? Math.min(GAME_META.totalLevels, maxCompletedId + 1) : 1));

    const currentLevelId =
      typeof p.currentLevelId === 'number' && Number.isInteger(p.currentLevelId)
        ? Math.max(1, Math.min(unlockedLevel, p.currentLevelId))
        : 1;

    const validScreens = Object.values(SCREENS);
    const lastScreen = validScreens.includes(p.lastScreen) ? p.lastScreen : SCREENS.MAIN_MENU;
    const campaignCompleted = Boolean(p.campaignCompleted || completedLevels[GAME_META.totalLevels]);

    const achievements = {};
    if (p.achievements && typeof p.achievements === 'object') {
      for (const [achId, ts] of Object.entries(p.achievements)) {
        if (typeof ts === 'number' && Number.isFinite(ts)) {
          achievements[achId] = ts;
        }
      }
    }

    const st = p.stats && typeof p.stats === 'object' ? p.stats : {};
    const safeInt = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

    return {
      schemaVersion: STORAGE_CONFIG.schemaVersion,
      settings,
      progress: {
        unlockedLevel,
        currentLevelId,
        lastScreen,
        campaignCompleted,
        completedLevels,
        achievements,
        stats: {
          totalAttempts: safeInt(st.totalAttempts),
          totalWins: safeInt(st.totalWins),
          perfectCancels: safeInt(st.perfectCancels),
          totalMovesUsed: safeInt(st.totalMovesUsed)
        }
      }
    };
  }

  /**
   * Load and sanitize save data from storage.
   */
  load() {
    if (!this.storage) return this.createDefaultSave();
    try {
      const text = this.storage.getItem(this.key);
      if (!text) return this.createDefaultSave();
      const parsed = JSON.parse(text);
      return this.sanitize(parsed);
    } catch {
      return this.createDefaultSave();
    }
  }

  /**
   * Persist current settings and progression to storage.
   */
  save(settings, progress) {
    if (!this.storage) return false;
    try {
      const payload = this.sanitize({
        schemaVersion: STORAGE_CONFIG.schemaVersion,
        settings,
        progress
      });
      this.storage.setItem(this.key, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Reset only player progression while preserving audio/display settings.
   */
  resetProgressOnly(currentSettings) {
    const defaults = this.createDefaultSave();
    this.save(currentSettings, defaults.progress);
    return defaults.progress;
  }
}
