import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { StateStore } from '../src/core/StateStore.js';
import { SaveSystem } from '../src/persistence/SaveSystem.js';
import { ProgressionManager } from '../src/progression/ProgressionManager.js';
import { AchievementSystem } from '../src/progression/AchievementSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

describe('SaveSystem, ProgressionManager, and AchievementSystem', () => {
  it('recovers cleanly from corrupted JSON save payloads', () => {
    const storage = createMemoryStorage();
    storage.setItem('g1271_herbarium_interferometer_save', '{invalid-json!!!');
    const saveSystem = new SaveSystem(storage);
    const loaded = saveSystem.load();

    assert.equal(loaded.schemaVersion, 1);
    assert.equal(loaded.progress.unlockedLevel, 1);
    assert.equal(loaded.settings.masterVolume, 0.8);
  });

  it('sanitizes out-of-range settings and level IDs', () => {
    const storage = createMemoryStorage();
    const saveSystem = new SaveSystem(storage);
    const sanitized = saveSystem.sanitize({
      schemaVersion: 1,
      settings: { masterVolume: 99, graphicsQuality: 'ultra-bogus', muted: true },
      progress: { unlockedLevel: 999, completedLevels: { 1: { stars: 9, bestScore: 1500, bestTime: 4.2, accuracy: 99 } } }
    });

    assert.equal(sanitized.settings.masterVolume, 1);
    assert.equal(sanitized.settings.graphicsQuality, 'high');
    assert.equal(sanitized.progress.unlockedLevel, 20);
    assert.equal(sanitized.progress.completedLevels[1].stars, 3);
  });

  it('persists wins, unlocks next level, unlocks achievements, and preserves settings on reset', () => {
    const storage = createMemoryStorage();
    const eventBus = new EventBus();
    const store = new StateStore(eventBus);
    const saveSystem = new SaveSystem(storage);
    const prog = new ProgressionManager(store, eventBus, saveSystem);
    const ach = new AchievementSystem(store, eventBus, saveSystem);

    store.updateSettings({ masterVolume: 0.42, muted: true });
    eventBus.emit('sim:won', {
      levelId: 1,
      score: 1850,
      stars: 3,
      timeTaken: 7.4,
      accuracy: 99.1,
      moves: 2
    });

    const reloaded = saveSystem.load();
    assert.equal(reloaded.progress.unlockedLevel, 2);
    assert.equal(reloaded.progress.completedLevels[1].bestScore, 1850);
    assert.ok(reloaded.progress.achievements.first_silence);
    assert.ok(reloaded.progress.achievements.perfect_cancel);
    assert.ok(reloaded.progress.achievements.triple_star);
    assert.ok(reloaded.progress.achievements.speed_stabilizer);

    eventBus.emit('progress:reset');
    const afterReset = saveSystem.load();
    assert.equal(afterReset.progress.unlockedLevel, 1);
    assert.deepEqual(afterReset.progress.completedLevels, {});
    assert.equal(afterReset.settings.masterVolume, 0.42);
    assert.equal(afterReset.settings.muted, true);

    prog.destroy();
    ach.destroy();
  });
});
