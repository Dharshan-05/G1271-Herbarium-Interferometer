import { TIER_1_LEVELS } from './tiers/tier1.js';
import { TIER_2_LEVELS } from './tiers/tier2.js';
import { TIER_3_LEVELS } from './tiers/tier3.js';
import { TIER_4_LEVELS } from './tiers/tier4.js';

/**
 * Complete 20-chamber catalog ordered from Chamber 01 to Chamber 20.
 */
export const ALL_LEVELS = [
  ...TIER_1_LEVELS,
  ...TIER_2_LEVELS,
  ...TIER_3_LEVELS,
  ...TIER_4_LEVELS
];

/**
 * Retrieve a deep-cloned chamber configuration by numeric ID (1..20).
 * @param {number} levelId
 * @returns {object}
 */
export function getLevelConfig(levelId) {
  const found = ALL_LEVELS.find((lvl) => lvl.id === levelId) || ALL_LEVELS[0];
  return JSON.parse(JSON.stringify(found));
}
