const BAYESIAN_PRIOR = 3;

/**
 * Calculates attendance reliability score (0..100 integer) using Bayesian smoothing:
 * ((attended + 3) / (attended + noshow + 3)) * 100
 */
export function calculateReliability(attendedCount: number, noshowCount: number): number {
  const safeAttended = Math.max(0, Number.isFinite(attendedCount) ? attendedCount : 0);
  const safeNoshow = Math.max(0, Number.isFinite(noshowCount) ? noshowCount : 0);

  const raw = ((safeAttended + BAYESIAN_PRIOR) / (safeAttended + safeNoshow + BAYESIAN_PRIOR)) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Returns a short editorial label for a reliability percentage.
 */
export function getReliabilityLabel(score: number): string {
  if (score >= 90) return 'Fiable';
  if (score >= 75) return 'Regular';
  if (score >= 55) return 'Irregular';
  return 'Riesgo';
}
