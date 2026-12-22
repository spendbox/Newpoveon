import { normalCdf, percentileOf, scaled } from "./norms";
import { pick, rng } from "./rng";
import type { Checked } from "./engines";

/**
 * Focus Test (the classic Stroop task): a colour word appears in a coloured ink, like the word BLUE
 * written in red. Tap the colour of the INK, not what the word says. Half the words match their ink,
 * half clash. It measures how well you stay on task when your brain wants to read the word.
 *
 * The words come from the play's seed (new every time). Right and wrong answers are checked on the
 * server; the times come from the browser, so only times a person can make are accepted.
 */
export const COLOURS = [
  { name: "Red", hex: "#d93025" },
  { name: "Blue", hex: "#1a5fd0" },
  { name: "Green", hex: "#188038" },
  { name: "Yellow", hex: "#e0a100" },
] as const;
export const WORDS = 24;
export const LIMIT_MS = 3000; // no tap by then counts as a miss
export const GAP_MS = 350;

export interface Word { word: number; ink: number; clash: boolean }

/** The 24 words for a play: 12 matching, 12 clashing, shuffled, never the same ink three times running. */
export function words(seed: string, n = WORDS): Word[] {
  const r = rng(n === WORDS ? `${seed}|stroop` : `${seed}|stroop|${n}`);
  const list: Word[] = [];
  for (let i = 0; i < n; i++) {
    const ink = i % 4;
    const clash = i >= n / 2;
    list.push({ ink, word: clash ? (ink + 1 + pick(r, 3)) % 4 : ink, clash });
  }
  for (let i = list.length - 1; i > 0; i--) { const j = pick(r, i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  for (let i = 2; i < list.length; i++) {
    if (list[i].ink === list[i - 1].ink && list[i].ink === list[i - 2].ink) {
      const k = list.findIndex((w, j) => j > i && w.ink !== list[i].ink);
      if (k > 0) [list[i], list[k]] = [list[k], list[i]];
    }
  }
  return list;
}

/** Typical adults tapping on a phone, for the estimate used until enough people have played on Poveon. */
const NORM = { speed: { mean: 900, sd: 170 }, clash: { mean: 120, sd: 70 }, accuracy: { mean: 0.95, sd: 0.05 } };
const COMPOSITE_SD = 0.7;
export const FOCUS_SOURCE = "Estimate from published Stroop research (for example MacLeod, 1991); tapping on a phone adds a little time.";

export interface FocusAnswer { c: number; ms: number }
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (z: number) => Math.max(1, Math.min(99, Math.round(normalCdf(z) * 100)));

export function checkFocus(seed: string, answers: unknown, n = WORDS): Checked | null {
  if (!Array.isArray(answers) || answers.length !== n) return null;
  const list = words(seed, n);
  const rows: { ok: boolean; ms: number; clash: boolean }[] = [];
  for (const [i, a] of (answers as FocusAnswer[]).entries()) {
    if (!a || !Number.isInteger(a.c) || a.c < -1 || a.c > 3 || !Number.isInteger(a.ms) || a.ms < 100 || a.ms > LIMIT_MS) return null;
    if (a.c === -1 && a.ms !== LIMIT_MS) return null;
    rows.push({ ok: a.c === list[i].ink, ms: a.ms, clash: list[i].clash });
  }
  const right = rows.filter((r) => r.ok);
  const accuracy = right.length / n;
  const speed = Math.round(mean(right.map((r) => r.ms)) || LIMIT_MS);
  const rightClash = right.filter((r) => r.clash), rightMatch = right.filter((r) => !r.clash);
  // No clashing word right at all means the word was read instead of the ink: the lowest focus mark.
  const clashMs = rightClash.length && rightMatch.length ? Math.round(mean(rightClash.map((r) => r.ms)) - mean(rightMatch.map((r) => r.ms))) : null;
  const zs = {
    accuracy: Math.max(-3, (accuracy - NORM.accuracy.mean) / NORM.accuracy.sd),
    // Being quick only counts when the answers are mostly right.
    speed: Math.min(accuracy < 0.8 ? 0 : 3, (NORM.speed.mean - speed) / NORM.speed.sd),
    clash: clashMs === null ? -3 : Math.max(-3, (NORM.clash.mean - clashMs) / NORM.clash.sd),
  };
  const z = (zs.accuracy + zs.speed + zs.clash) / 3 / COMPOSITE_SD;
  return {
    score: scaled(z),
    percentile: percentileOf(z),
    note: `${right.length} of ${n} right · ${speed} ms a word`,
    minMs: rows.reduce((a, r) => a + r.ms, 0),
    parts: [
      { title: "Accuracy", value: `${right.length} of ${n} right`, percentile: pct(zs.accuracy), typical: `Most adults: ${Math.round(n * 0.9)} to ${n} right` },
      { title: "Speed", value: `${speed} ms a word`, percentile: pct(zs.speed), typical: "Most adults: 750 to 1,050 ms" },
      { title: "Focus when they clash", value: clashMs === null ? "read the word" : clashMs > 0 ? `${clashMs} ms slower` : "no slower", percentile: pct(zs.clash), typical: "Most adults slow down by 50 to 200 ms" },
    ],
    details: { answers },
  };
}
