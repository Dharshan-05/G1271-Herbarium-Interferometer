import { DIFFICULTY } from '../config/constants.js';

/**
 * Validate and normalize a 2D spatial chamber level configuration.
 */
export function defineLevel(raw) {
  const specimens = raw.specimens || raw.payloads || [];
  if (!raw.id || !raw.name || !raw.emitters || specimens.length === 0) {
    throw new Error(`Invalid spatial level definition for id=${raw.id}`);
  }
  return {
    id: raw.id,
    code: `CHAMBER ${String(raw.id).padStart(2, '0')}`,
    name: raw.name,
    difficulty: raw.difficulty || DIFFICULTY.FUNDAMENTAL,
    summary: raw.summary || '',
    tutorialHint: raw.tutorialHint || null,
    parTime: raw.parTime ?? 28,
    parMoves: raw.parMoves ?? 6,
    timeLimit: raw.timeLimit ?? null,
    moveLimit: raw.moveLimit ?? null,
    emitters: raw.emitters,
    obstacles: raw.obstacles || [],
    specimens,
    payloads: specimens,
    solution: raw.solution || []
  };
}
