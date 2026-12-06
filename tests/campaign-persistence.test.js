import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../src/config/constants.js';
import { EventBus } from '../src/core/EventBus.js';
import { StateStore } from '../src/core/StateStore.js';
import { SaveSystem } from '../src/persistence/SaveSystem.js';
import { ProgressionManager } from '../src/progression/ProgressionManager.js';
import { SimulationEngine } from '../src/physics/SimulationEngine.js';
import { getLevelConfig } from '../src/levels/levels.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function bootSession(storage) {
  const eventBus = new EventBus();
  const store = new StateStore(eventBus);
  const saveSystem = new SaveSystem(storage);
  const saved = saveSystem.load();
  store.updateSettings(saved.settings);
  store.setProgress(saved.progress);
  const prog = new ProgressionManager(store, eventBus, saveSystem);
  return { eventBus, store, saveSystem, prog };
}

describe('Persistent 20-Level Campaign & Refresh Restoration', () => {
  it('TEST 1: Start Level 1 -> Refresh -> verifies saved state', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    s1.eventBus.emit('scene:navigated', { screenId: SCREENS.GAMEPLAY, params: { levelId: 1 } });
    s1.eventBus.emit('sim:started', { levelId: 1 });

    // Simulate browser refresh
    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.currentLevelId, 1);
    assert.equal(s2.store.get().progress.lastScreen, SCREENS.GAMEPLAY);
    assert.equal(s2.store.get().progress.unlockedLevel, 1);
  });

  it('TEST 2: Complete Level 1 -> Refresh -> verifies Level 2 unlocked', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    s1.eventBus.emit('sim:won', { levelId: 1, score: 1500, stars: 3, timeTaken: 8.5, accuracy: 96, moves: 2 });

    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.unlockedLevel, 2);
    assert.equal(s2.store.get().progress.completedLevels[1].stars, 3);
    assert.equal(s2.store.get().progress.completedLevels[1].bestScore, 1500);
  });

  it('TEST 3: Start Level 5 -> Refresh -> verifies Level 5 remains active', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    for (let id = 1; id <= 4; id += 1) {
      s1.eventBus.emit('sim:won', { levelId: id, score: 1200, stars: 2, timeTaken: 12, accuracy: 92, moves: 4 });
    }
    s1.eventBus.emit('scene:navigated', { screenId: SCREENS.GAMEPLAY, params: { levelId: 5 } });
    s1.eventBus.emit('sim:started', { levelId: 5 });

    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.unlockedLevel, 5);
    assert.equal(s2.store.get().progress.currentLevelId, 5);
    assert.equal(s2.store.get().progress.lastScreen, SCREENS.GAMEPLAY);
  });

  it('TEST 4: Complete Levels 1-10 -> Refresh -> verifies all 10 completion records', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    for (let id = 1; id <= 10; id += 1) {
      s1.eventBus.emit('sim:won', { levelId: id, score: 1000 + id * 50, stars: 3, timeTaken: 10, accuracy: 95, moves: 3 });
    }

    const s2 = bootSession(storage);
    const summary = s2.store.getSummary();
    assert.equal(summary.completedCount, 10);
    assert.equal(summary.totalStars, 30);
    assert.equal(s2.store.get().progress.unlockedLevel, 11);
  });

  it('TEST 5: Complete Level 20 -> Refresh -> verifies campaign completion', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    for (let id = 1; id <= 20; id += 1) {
      s1.eventBus.emit('sim:won', { levelId: id, score: 1400, stars: 3, timeTaken: 11, accuracy: 96, moves: 4 });
    }
    s1.eventBus.emit('scene:navigated', { screenId: SCREENS.CAMPAIGN_COMPLETE });

    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.campaignCompleted, true);
    assert.equal(s2.store.get().progress.lastScreen, SCREENS.CAMPAIGN_COMPLETE);
    assert.equal(s2.store.getSummary().completedCount, 20);
    assert.equal(s2.store.getSummary().totalStars, 60);
  });

  it('TEST 6: Replay Level 3 with lower score -> preserves previous best score & stars', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    s1.eventBus.emit('sim:won', { levelId: 3, score: 2100, stars: 3, timeTaken: 7.2, accuracy: 98, moves: 2 });
    s1.eventBus.emit('sim:won', { levelId: 3, score: 900, stars: 1, timeTaken: 34.0, accuracy: 82, moves: 12 });

    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.completedLevels[3].bestScore, 2100);
    assert.equal(s2.store.get().progress.completedLevels[3].stars, 3);
    assert.equal(s2.store.get().progress.completedLevels[3].bestTime, 7.2);
  });

  it('TEST 7: Corrupted save data -> recovers safely without crashing', () => {
    const storage = createMemoryStorage();
    storage.setItem('g1271_herbarium_interferometer_save', '{{corrupted_json');
    const s = bootSession(storage);
    assert.equal(s.store.get().progress.unlockedLevel, 1);
    assert.equal(s.store.get().progress.currentLevelId, 1);
    assert.equal(s.store.get().progress.lastScreen, SCREENS.MAIN_MENU);
  });

  it('TEST 8 & TEST 9: Reset current level preserves campaign; explicit progress:reset clears progress but keeps settings', () => {
    const storage = createMemoryStorage();
    const s1 = bootSession(storage);
    s1.store.updateSettings({ masterVolume: 0.35, muted: true });
    s1.eventBus.emit('sim:won', { levelId: 1, score: 1500, stars: 3, timeTaken: 8, accuracy: 96, moves: 2 });
    s1.eventBus.emit('sim:won', { levelId: 2, score: 1600, stars: 3, timeTaken: 9, accuracy: 95, moves: 3 });

    // TEST 9: Resetting current level simulation keeps campaign progress intact
    const sim3 = new SimulationEngine(getLevelConfig(3), s1.eventBus);
    sim3.adjustEmitter(0, 'phase', 90);
    sim3.reset();
    assert.equal(s1.store.get().progress.unlockedLevel, 3);
    assert.equal(s1.store.getSummary().completedCount, 2);

    // TEST 8: Explicit progress:reset wipes progress & preserves settings
    s1.eventBus.emit('progress:reset');
    const s2 = bootSession(storage);
    assert.equal(s2.store.get().progress.unlockedLevel, 1);
    assert.equal(s2.store.get().progress.currentLevelId, 1);
    assert.equal(s2.store.getSummary().completedCount, 0);
    assert.equal(s2.store.get().settings.masterVolume, 0.35);
    assert.equal(s2.store.get().settings.muted, true);
  });

  it('TEST 10: Close and reopen storage -> preserves full campaign data', () => {
    const rawMap = {};
    const storageA = {
      getItem: (k) => (k in rawMap ? rawMap[k] : null),
      setItem: (k, v) => { rawMap[k] = String(v); },
      removeItem: (k) => { delete rawMap[k]; }
    };
    const sA = bootSession(storageA);
    sA.eventBus.emit('sim:won', { levelId: 1, score: 1700, stars: 3, timeTaken: 6, accuracy: 97, moves: 2 });
    sA.eventBus.emit('scene:navigated', { screenId: SCREENS.GAMEPLAY, params: { levelId: 2 } });

    // Simulate brand new browser session reading the persisted backing store
    const storageB = {
      getItem: (k) => (k in rawMap ? rawMap[k] : null),
      setItem: (k, v) => { rawMap[k] = String(v); },
      removeItem: (k) => { delete rawMap[k]; }
    };
    const sB = bootSession(storageB);
    assert.equal(sB.store.get().progress.unlockedLevel, 2);
    assert.equal(sB.store.get().progress.currentLevelId, 2);
    assert.equal(sB.store.get().progress.lastScreen, SCREENS.GAMEPLAY);
    assert.equal(sB.store.get().progress.completedLevels[1].bestScore, 1700);
  });
});
