import { DIFFICULTY } from '../config/constants.js';

/**
 * Validate and normalize a chamber level configuration.
 * Ensures deterministic physics defaults and required metadata fields.
 * @param {object} raw
 * @returns {object}
 */
export function defineLevel(raw) {
  if (!raw.id || !raw.name || !raw.emitters || !raw.payloads) {
    throw new Error(`Invalid level definition for id=${raw.id}`);
  }
  return {
    id: raw.id,
    code: `CHAMBER ${String(raw.id).padStart(2, '0')}`,
    name: raw.name,
    difficulty: raw.difficulty || DIFFICULTY.FUNDAMENTAL,
    summary: raw.summary || '',
    tutorialHint: raw.tutorialHint || null,
    parTime: raw.parTime ?? 25,
    parMoves: raw.parMoves ?? 6,
    timeLimit: raw.timeLimit ?? null,
    moveLimit: raw.moveLimit ?? null,
    emitters: raw.emitters,
    obstacles: raw.obstacles || [],
    payloads: raw.payloads,
    solution: raw.solution || []
  };
}
