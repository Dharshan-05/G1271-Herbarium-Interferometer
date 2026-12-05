import { ALL_LEVELS } from './levels.js';

/**
 * Single authoritative metadata projection derived directly from ALL_LEVELS,
 * ensuring level cards, chamber intros, objectives, and simulation never diverge.
 */
export const LEVEL_METADATA = ALL_LEVELS.map((lvl) => ({
  id: lvl.id,
  code: lvl.code,
  name: lvl.name,
  difficulty: lvl.difficulty,
  summary: lvl.summary
}));
