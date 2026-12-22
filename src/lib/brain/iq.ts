import { percentileOf, scaled } from "./norms";
import { pick, rng } from "./rng";
import type { Checked } from "./engines";

/**
 * The IQ Test: pattern puzzles in the style of matrix reasoning tests. Each puzzle is a 3 × 3 grid of
 * shapes with the last square missing; the shapes change by hidden rules along each row (how many,
 * which shape, how big, how filled). Pick the piece that completes the pattern from 8 choices.
 *
 * Every puzzle is made fresh from the play's secret seed, so there's no answer list to look up or
 * remember. The seed for a real play is derived on the server with a key the browser never sees,
 * so the answers can't be worked out from the page; the server re-makes the puzzles to mark them.
 *
 * 20 puzzles, 4 at each of 5 levels, getting harder. The score is an ability estimate that allows
 * for lucky guesses. Until enough people have played, how hard each level is comes from its design,
 * not from measured norms, and the result says so. It is not an official IQ assessment.
 */
export const SHAPES = ["circle", "square", "triangle", "diamond", "hexagon", "star"] as const;
export interface Cell { shape: number; count: number; size: number; fill: number }
export interface Puzzle { level: number; grid: Cell[]; options: Cell[]; answer: number }
/** What the browser gets: the grid without its last square, and the choices (no answer). */
export interface PuzzleView { level: number; grid: Cell[]; options: Cell[] }

export const PUZZLES = 20;
export const LEVELS = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
export const OPTIONS = 8;
export const LIMIT_MIN = 20;

type Attr = keyof Cell;
const ATTRS: Attr[] = ["shape", "count", "size", "fill"];
const VALUES: Record<Attr, number[]> = { shape: [0, 1, 2, 3, 4, 5], count: [1, 2, 3, 4, 5, 6], size: [0, 1, 2], fill: [0, 1, 2] };

type Rule =
  | { kind: "same"; v: number }
  | { kind: "prog"; rows: number[][] } // each row steps up or down
  | { kind: "dist"; vals: number[]; shift: number } // each row holds the same three values, in a turning order
  | { kind: "sum"; rows: number[][] }; // count only: third = first + second

const value = (rule: Rule, r: number, c: number): number => {
  switch (rule.kind) {
    case "same": return rule.v;
    case "prog": case "sum": return rule.rows[r][c];
    case "dist": return rule.vals[(c + r * rule.shift) % 3];
  }
};

function threeOf(r: () => number, pool: number[]): number[] {
  const p = [...pool];
  return [0, 1, 2].map(() => p.splice(pick(r, p.length), 1)[0]);
}

function makeRule(r: () => number, attr: Attr, kind: Rule["kind"]): Rule {
  if (kind === "same") return { kind, v: VALUES[attr][pick(r, VALUES[attr].length)] };
  if (kind === "dist") return { kind, vals: threeOf(r, VALUES[attr]), shift: 1 + pick(r, 2) };
  if (kind === "sum") {
    return { kind, rows: [0, 1, 2].map(() => { const a = 1 + pick(r, 3), b = 1 + pick(r, 3); return [a, b, a + b]; }) };
  }
  // A progression: counts step by one from a different start in each row; size and fill run small → big (or back).
  const up = pick(r, 2) === 0;
  if (attr === "count") return { kind, rows: [0, 1, 2].map(() => { const s = up ? 1 + pick(r, 4) : 3 + pick(r, 4); return [s, s + (up ? 1 : -1), s + (up ? 2 : -2)]; }) };
  const row = up ? [0, 1, 2] : [2, 1, 0];
  return { kind, rows: [row, row, row] };
}

/** Which rule each attribute follows, by level. Higher levels change more things at once, with trickier rules. */
function plan(r: () => number, level: number): Record<Attr, Rule["kind"]> {
  const order = [...ATTRS];
  for (let i = order.length - 1; i > 0; i--) { const j = pick(r, i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const varying = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : 4;
  const out = {} as Record<Attr, Rule["kind"]>;
  order.forEach((a, i) => {
    if (i >= varying) { out[a] = "same"; return; }
    if (a === "shape") { out[a] = "dist"; return; } // shapes have no order, so they can only rotate through a set
    if (level === 5 && a === "count") { out[a] = "sum"; return; }
    out[a] = level <= 2 ? (pick(r, 2) ? "prog" : "dist") : level === 3 ? (pick(r, 3) ? "dist" : "prog") : "dist";
  });
  return out;
}

const same = (a: Cell, b: Cell) => ATTRS.every((k) => a[k] === b[k]);

export function makePuzzle(seed: string, index: number): Puzzle {
  const level = LEVELS[index] ?? 5;
  const r = rng(`${seed}|iq|${index}`);
  const kinds = plan(r, level);
  const rules = Object.fromEntries(ATTRS.map((a) => [a, makeRule(r, a, kinds[a])])) as Record<Attr, Rule>;
  const grid: Cell[] = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) grid.push(Object.fromEntries(ATTRS.map((a) => [a, value(rules[a], row, col)])) as unknown as Cell);
  const answer = grid[8];

  // Wrong choices: the answer with one thing changed (two at the top levels), using values seen in the
  // grid so they all look plausible. Changed things are spread out so no single feature gives it away.
  const options: Cell[] = [answer];
  const changeable = ATTRS.filter((a) => kinds[a] !== "same");
  for (let tries = 0; options.length < OPTIONS && tries < 400; tries++) {
    const c = { ...answer };
    const n = level >= 4 && tries % 3 === 2 ? 2 : 1;
    const pool = tries < 200 && changeable.length ? changeable : ATTRS;
    for (let k = 0; k < n; k++) {
      const a = pool[pick(r, pool.length)];
      const seen = [...new Set(grid.map((g) => g[a]))].filter((v) => v !== answer[a]);
      const vals = seen.length && tries < 300 ? seen : VALUES[a].filter((v) => v !== answer[a]);
      c[a] = vals[pick(r, vals.length)];
    }
    if (!options.some((o) => same(o, c))) options.push(c);
  }
  for (let i = options.length - 1; i > 0; i--) { const j = pick(r, i + 1); [options[i], options[j]] = [options[j], options[i]]; }
  return { level, grid: grid.slice(0, 8), options, answer: options.findIndex((o) => same(o, answer)) };
}

export const viewOf = ({ level, grid, options }: Puzzle): PuzzleView => ({ level, grid, options });
export const puzzles = (seed: string) => Array.from({ length: PUZZLES }, (_, i) => makePuzzle(seed, i));

/**
 * Scoring: an ability estimate (item response theory). Each level has a set difficulty on the usual
 * scale, and with 8 choices a guess is right 1 time in 8, which the estimate allows for. The estimate
 * is the average over all likely abilities (so a perfect or empty sheet still gets a sensible score).
 */
const DIFFICULTY = [-2, -1, 0, 0.9, 1.8]; // level 1 … 5, in standard deviations
const SLOPE = 1.6;
const GUESS = 1 / OPTIONS;
const pRight = (theta: number, level: number) => GUESS + (1 - GUESS) / (1 + Math.exp(-SLOPE * (theta - DIFFICULTY[level - 1])));

export function ability(right: boolean[]): number {
  let top = 0, bottom = 0;
  for (let t = -4; t <= 4.0001; t += 0.05) {
    let w = Math.exp(-(t * t) / 2);
    right.forEach((ok, i) => { const p = pRight(t, LEVELS[i]); w *= ok ? p : 1 - p; });
    top += t * w; bottom += w;
  }
  return bottom ? top / bottom : 0;
}

export const IQ_SOURCE = "Early estimate: until enough people have played on Poveon, this uses how hard each puzzle level is designed to be, not measured test norms. Not an official IQ assessment.";

const GROUPS = [
  { title: "Easier puzzles (1 to 8)", from: 0, to: 8 },
  { title: "Medium puzzles (9 to 14)", from: 8, to: 14 },
  { title: "Hardest puzzles (15 to 20)", from: 14, to: 20 },
];

/** Marks a finished test. Answers: the choice picked for each puzzle (-1 = skipped or out of time). */
export function checkIQ(seed: string, answers: unknown): Checked | null {
  if (!Array.isArray(answers) || answers.length !== PUZZLES || answers.some((a) => !Number.isInteger(a) || a < -1 || a >= OPTIONS)) return null;
  const right = puzzles(seed).map((p, i) => answers[i] === p.answer);
  const theta = ability(right);
  const n = right.filter(Boolean).length;
  return {
    score: scaled(theta),
    percentile: percentileOf(theta),
    note: `${n} of ${PUZZLES} puzzles right`,
    minMs: 0, // rushing only lowers the score, and the answers never reach the page
    parts: GROUPS.map((g) => ({
      title: g.title,
      value: `${right.slice(g.from, g.to).filter(Boolean).length} of ${g.to - g.from}`,
      typical: g.from === 0 ? "Most adults get nearly all of these" : g.from === 8 ? "Most adults get about half or more" : "Few people get most of these",
    })),
    details: { answers, right },
  };
}
