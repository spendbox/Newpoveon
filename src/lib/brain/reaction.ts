import { percentileOf, scaled } from "./norms";
import { rng } from "./rng";
import type { Checked } from "./engines";

/**
 * Reaction Time: a box turns green after a random wait; tap it as fast as you can. Five counted taps.
 * Tapping before green is a "too soon" and that try is done again. The score uses the middle
 * (median) time, so one slow or lucky tap doesn't decide it.
 *
 * The waits come from the play's seed, so they're new every time and can't be learned.
 * A browser can't prove how fast someone tapped, so the server only accepts times a person can make.
 */
export const TAPS = 5;
export const MIN_MS = 100; // faster than this is guessing, not reacting
export const MAX_MS = 1500;

/** How long to wait before the box turns green, for each try (1.5 to 4 seconds). */
export const delay = (seed: string, attempt: number) => Math.round(1500 + rng(`${seed}|wait|${attempt}`)() * 2500);

/**
 * Typical adults, for the estimate used until enough people have played on Poveon. Simple visual
 * reaction time averages about 250 ms on a computer; phone screens and taps add a little.
 */
const NORM = { mean: 300, sd: 45 };
const BEST = { mean: 255, sd: 40 };
export const REACTION_SOURCE = "Estimate from published simple reaction time research (adults average about 250 ms on a computer; phone screens add a little delay).";

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

export interface ReactionAnswers { times: number[]; early: number }

export function checkReaction(_seed: string, answers: unknown): Checked | null {
  if (!answers || typeof answers !== "object") return null;
  const { times, early } = answers as Partial<ReactionAnswers>;
  if (!Array.isArray(times) || times.length !== TAPS || times.some((t) => !Number.isInteger(t) || t < MIN_MS || t > MAX_MS)) return null;
  if (!Number.isInteger(early) || (early as number) < 0 || (early as number) > 30) return null;
  const mid = median(times);
  const best = Math.min(...times);
  const wobble = Math.round(times.reduce((a, t) => a + Math.abs(t - mid), 0) / times.length);
  const z = (NORM.mean - mid) / NORM.sd; // faster is better
  return {
    score: scaled(z),
    percentile: percentileOf(z),
    note: `Your average reaction: ${mid} ms`,
    minMs: TAPS * 1500,
    parts: [
      { title: "Average speed", value: `${mid} ms`, percentile: percentileOf(z), typical: "Most adults: 250 to 350 ms on a phone" },
      { title: "Fastest tap", value: `${best} ms`, percentile: percentileOf((BEST.mean - best) / BEST.sd), typical: "Most adults' best: 215 to 295 ms" },
      { title: "Steadiness", value: `varies by ${wobble} ms`, typical: "Smaller means steadier" },
      { title: "Too-soon taps", value: String(early), typical: "Tapping before the box turned green" },
    ],
    details: { times, early },
  };
}
