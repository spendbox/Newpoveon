/**
 * Turning a result into a score people know: the IQ-style scale (average 100, most people
 * between 85 and 115) and a percentile ("better than 70% of adults").
 */

/** Standard normal cumulative probability (Abramowitz and Stegun 26.2.17; error under 1e-7). */
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

/** A z-score on the 100/15 scale, kept between 55 and 145 (the edge of what a short test can tell). */
export const scaled = (z: number) => Math.max(55, Math.min(145, Math.round(100 + 15 * z)));

/** Percentile from 1 to 99 (a short test can't honestly say "better than everyone"). */
export const percentileOf = (z: number) => Math.max(1, Math.min(99, Math.round(normalCdf(z) * 100)));

/** Percentile from real players' scores (used once enough people have played). */
export function percentileAmong(score: number, scores: number[]): number {
  if (!scores.length) return 50;
  const below = scores.filter((s) => s < score).length;
  const same = scores.filter((s) => s === score).length;
  return Math.max(1, Math.min(99, Math.round(((below + same / 2) / scores.length) * 100)));
}

/** Plain words for a score on the 100/15 scale. */
export function band(score: number): string {
  if (score >= 130) return "Very high";
  if (score >= 115) return "Above average";
  if (score > 85) return "Average";
  if (score > 70) return "Below average";
  return "Low";
}
