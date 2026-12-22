import { normalCdf, percentileOf, scaled } from "./norms";
import { pick, rng } from "./rng";

/**
 * The Memory Test: three rounds, each a classic "span" test.
 *  1. Numbers forward: numbers appear one at a time; type them back in the same order.
 *  2. Numbers backward: the same, but type them in reverse order.
 *  3. Tiles: squares light up one at a time on a 4 by 4 grid; tap them in the same order.
 * Each round starts short. Get one right and the next is one longer; miss twice at the same length
 * and the round ends. Your span is the longest you got right.
 *
 * Every play has its own random seed, so the sequences are new each time (nothing to memorise).
 * The same code runs in the browser (to play) and on the server (to check the answers and score),
 * so a score can't be made up.
 */
export type MemoryPart = "forward" | "backward" | "tiles";
export const MEMORY_PARTS: MemoryPart[] = ["forward", "backward", "tiles"];

export const PART: Record<MemoryPart, { title: string; start: number; max: number; showMs: number; gapMs: number }> = {
  forward: { title: "Numbers forward", start: 3, max: 11, showMs: 800, gapMs: 250 },
  backward: { title: "Numbers backward", start: 2, max: 10, showMs: 800, gapMs: 250 },
  tiles: { title: "Tiles", start: 3, max: 10, showMs: 650, gapMs: 250 },
};
export const GRID = 4; // 4 × 4 tiles

/**
 * Typical adult results, for the estimate used until enough people have played on Poveon.
 * Approximate means and spreads from published adult norms for digit span and Corsi blocks
 * (for example Monaco et al., 2013, Neurological Sciences; Wechsler digit span norms).
 */
export const NORMS: Record<MemoryPart, { mean: number; sd: number; typical: string }> = {
  forward: { mean: 6.5, sd: 1.25, typical: "Most adults: 5 to 8 numbers" },
  backward: { mean: 4.8, sd: 1.3, typical: "Most adults: 4 to 6 numbers" },
  tiles: { mean: 5.5, sd: 1.1, typical: "Most adults: 5 to 7 tiles" },
};
export const NORMS_SOURCE = "Estimate from published adult memory research (digit span and Corsi block norms, for example Monaco et al., 2013).";

/** One sequence: digits (0-9) or tile numbers (0-15). No item repeats straight after itself; tiles never repeat. */
export function sequence(seed: string, part: MemoryPart, length: number, attempt: number): number[] {
  const r = rng(`${seed}|${part}|${length}|${attempt}`);
  const out: number[] = [];
  if (part === "tiles") {
    const pool = Array.from({ length: GRID * GRID }, (_, i) => i);
    for (let i = 0; i < length; i++) out.push(pool.splice(pick(r, pool.length), 1)[0]);
    return out;
  }
  while (out.length < length) {
    const d = pick(r, 10);
    if (d !== out[out.length - 1]) out.push(d);
  }
  return out;
}

/** What counts as the right answer for a sequence. */
export const expected = (part: MemoryPart, seq: number[]) => (part === "backward" ? [...seq].reverse() : seq);

export interface Trial { length: number; attempt: number; correct: boolean }
export interface PartResult { part: MemoryPart; span: number; trials: Trial[] }

/** Where a round is up to: the next length and try, or done. */
export function nextStep(part: MemoryPart, trials: Trial[]): { length: number; attempt: number } | null {
  const { start, max } = PART[part];
  if (!trials.length) return { length: start, attempt: 0 };
  const last = trials[trials.length - 1];
  if (last.correct) return last.length >= max ? null : { length: last.length + 1, attempt: 0 };
  return last.attempt === 0 ? { length: last.length, attempt: 1 } : null;
}

/**
 * Replays a whole round from the seed and the answers given, in order. Returns null if the answers
 * don't fit the round (too many, too few, or not numbers), so a made-up result is refused.
 */
export function replayPart(seed: string, part: MemoryPart, answers: number[][]): PartResult | null {
  const trials: Trial[] = [];
  for (const ans of answers) {
    const step = nextStep(part, trials);
    if (!step || !Array.isArray(ans) || ans.length > 20 || ans.some((x) => !Number.isInteger(x) || x < 0 || x > 15)) return null;
    const want = expected(part, sequence(seed, part, step.length, step.attempt));
    trials.push({ ...step, correct: want.length === ans.length && want.every((v, i) => v === ans[i]) });
  }
  if (nextStep(part, trials) !== null) return null; // the round wasn't finished
  const best = trials.filter((t) => t.correct).reduce((m, t) => Math.max(m, t.length), 0);
  return { part, span: best || PART[part].start - 1, trials };
}

/** How long the sequences take to show, in ms (a real play can't be quicker than this). */
export const showTime = (r: PartResult) => r.trials.reduce((ms, t) => ms + t.length * (PART[r.part].showMs + PART[r.part].gapMs), 0);

/** The rounds are related, so the average of three z-scores varies less than one: this puts it back on the usual scale. */
const COMPOSITE_SD = 0.78;

export interface MemoryScore {
  score: number;
  percentile: number;
  parts: { part: MemoryPart; title: string; span: number; value: string; percentile: number; typical: string }[];
}

export function scoreMemory(parts: PartResult[]): MemoryScore {
  const zs = parts.map((p) => (p.span - NORMS[p.part].mean) / NORMS[p.part].sd);
  const z = zs.reduce((a, b) => a + b, 0) / zs.length / COMPOSITE_SD;
  return {
    score: scaled(z),
    percentile: percentileOf(z),
    parts: parts.map((p, i) => ({ part: p.part, title: PART[p.part].title, span: p.span, value: `${p.span} ${p.part === "tiles" ? "tiles" : "numbers"}`, percentile: Math.max(1, Math.min(99, Math.round(normalCdf(zs[i]) * 100))), typical: NORMS[p.part].typical })),
  };
}

/** The whole test, checked: answers for each round, in order. */
export function checkMemory(seed: string, answers: unknown): { parts: PartResult[]; minMs: number } | null {
  if (!answers || typeof answers !== "object") return null;
  const a = answers as Record<string, unknown>;
  const parts: PartResult[] = [];
  for (const p of MEMORY_PARTS) {
    if (!Array.isArray(a[p])) return null;
    const r = replayPart(seed, p, a[p] as number[][]);
    if (!r) return null;
    parts.push(r);
  }
  return { parts, minMs: parts.reduce((ms, r) => ms + showTime(r), 0) };
}
