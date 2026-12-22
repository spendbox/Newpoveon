import { checkFocus } from "./focus";
import { NORMS, PART, replayPart, showTime } from "./memory";
import { normalCdf, percentileOf, scaled } from "./norms";
import { checkReaction } from "./reaction";
import type { Checked } from "./engines";

/**
 * Brain Age: three short rounds from the other games (speed, memory and focus) in one go, then the
 * age whose average result is closest to yours. Speed, working memory and focus all slowly change
 * through adult life, so a mix of the three gives a rough "brain age".
 *
 * It's a game estimate, not a medical test: the age curve is a simple line drawn from published
 * research, not a measured norm, and the result says so.
 */
export const BA_TAPS = 5;
export const BA_WORDS = 16;
export const AGE_MIN = 16;
export const AGE_MAX = 99;

/**
 * Typical results by age, on the usual scale (0 = the average adult): about +0.5 at 20, 0 at 40,
 * −0.5 at 60 and −1 at 80. A rough straight line from published research on how processing speed,
 * working memory and focus change with age (for example Salthouse, 2009).
 */
const AT_20 = 0.5, PER_YEAR = 0.025;
export const ageFromZ = (z: number) => Math.max(18, Math.min(90, Math.round(20 + (AT_20 - z) / PER_YEAR)));
const COMPOSITE_SD = 0.75;

export const BRAIN_AGE_SOURCE = "Rough estimate: compares your speed, memory and focus with how they typically change with age in published research (for example Salthouse, 2009). A game estimate, not a medical test.";

export interface BrainAgeAnswers { age: number | null; reaction: unknown; memory: unknown; focus: unknown }

export function checkBrainAge(seed: string, answers: unknown): Checked | null {
  if (!answers || typeof answers !== "object") return null;
  const a = answers as Partial<BrainAgeAnswers>;
  const age = a.age === null || a.age === undefined ? null : a.age;
  if (age !== null && (!Number.isInteger(age) || age < AGE_MIN || age > AGE_MAX)) return null;
  const speed = checkReaction(seed, a.reaction);
  const mem = Array.isArray(a.memory) ? replayPart(seed, "forward", a.memory as number[][]) : null;
  const focus = checkFocus(seed, a.focus, BA_WORDS);
  if (!speed || !mem || !focus) return null;

  const zMem = (mem.span - NORMS.forward.mean) / NORMS.forward.sd;
  const zs = [(speed.score - 100) / 15, zMem, (focus.score - 100) / 15];
  const z = zs.reduce((x, y) => x + y, 0) / zs.length / COMPOSITE_SD;
  const brainAge = ageFromZ(z);
  const diff = age === null ? null : brainAge - age;
  const compare = diff === null ? "From your speed, memory and focus" : diff === 0 ? "The same as your real age" : `${Math.abs(diff)} year${Math.abs(diff) === 1 ? "" : "s"} ${diff < 0 ? "younger" : "older"} than your real age`;
  return {
    score: scaled(z),
    percentile: percentileOf(z),
    note: compare,
    headline: { value: brainAge, label: "Your brain age" },
    minMs: speed.minMs + showTime(mem) + focus.minMs,
    parts: [
      { title: "Speed", value: speed.parts[0].value, percentile: speed.parts[0].percentile, typical: speed.parts[0].typical },
      { title: "Memory", value: `${mem.span} numbers`, percentile: Math.max(1, Math.min(99, Math.round(normalCdf(zMem) * 100))), typical: NORMS.forward.typical },
      { title: "Focus", value: focus.note ?? "", percentile: focus.percentile, typical: "Colour words: right answers and speed together" },
    ],
    details: { age, brainAge, reaction: speed.details, memory: mem.trials, focus: focus.details },
  };
}

/** How the memory round starts and grows (the numbers-forward round of the Memory Test). */
export const BA_MEMORY = PART.forward;
