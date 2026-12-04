/**
 * Evaluates chamber score and 1–3 star rating from cancellation accuracy,
 * elapsed time, par time, and adjustment move efficiency.
 */
export class ScoringEngine {
  /**
   * Calculate final score and star rating upon chamber stabilization.
   * @param {object} params
   * @param {number} params.levelId
   * @param {number} params.accuracy Cancellation accuracy [0..100]
   * @param {number} params.timeTaken Elapsed seconds
   * @param {number} params.parTime Target par time in seconds
   * @param {number} params.moves Adjustment moves used
   * @param {number} params.parMoves Optimal/par adjustment moves
   * @returns {{ score: number, stars: number, accuracy: number, timeTaken: number, moves: number }}
   */
  static evaluate({ levelId, accuracy, timeTaken, parTime = 25, moves = 0, parMoves = 6 }) {
    const baseScore = 1000 + levelId * 120;
    const accuracyBonus = Math.round(Math.max(0, accuracy) * 12);

    const timeRatio = Math.max(0, (parTime - timeTaken) / Math.max(1, parTime));
    const timeBonus = Math.round(timeRatio * 650);

    const extraMoves = Math.max(0, moves - parMoves);
    const movePenalty = extraMoves * 35;

    const score = Math.max(400, baseScore + accuracyBonus + timeBonus - movePenalty);

    let stars = 1;
    if (accuracy >= 84 && extraMoves <= parMoves + 6 && timeTaken <= parTime * 1.8) {
      stars = 2;
    }
    if (accuracy >= 92 && extraMoves <= 4 && timeTaken <= parTime * 1.25) {
      stars = 3;
    }

    return {
      levelId,
      score,
      stars,
      accuracy: Math.round(accuracy * 10) / 10,
      timeTaken: Math.round(timeTaken * 10) / 10,
      moves
    };
  }
}
