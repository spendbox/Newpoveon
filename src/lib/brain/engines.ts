import type { GameSlug } from "./games";
import { BRAIN_AGE_SOURCE, checkBrainAge } from "./brain-age";
import { checkFocus, FOCUS_SOURCE } from "./focus";
import { checkIQ, IQ_SOURCE } from "./iq";
import { checkMemory, NORMS_SOURCE, scoreMemory } from "./memory";
import { checkReaction, REACTION_SOURCE } from "./reaction";
import type { ResultPart } from "./types";

/** A finished play, checked and scored. `minMs` is the quickest a real play can take. */
export interface Checked {
  score: number;
  percentile: number;
  parts: ResultPart[];
  minMs: number;
  note?: string;
  /** A different big number for the result card, like a brain age. */
  headline?: { value: number; label: string };
  details: Record<string, unknown>;
}

/** Where each game's estimate comes from (until enough people have played on Poveon). */
export const SOURCES: Record<GameSlug, string> = {
  memory: NORMS_SOURCE,
  reaction: REACTION_SOURCE,
  focus: FOCUS_SOURCE,
  iq: IQ_SOURCE,
  "brain-age": BRAIN_AGE_SOURCE,
};

function memory(seed: string, answers: unknown): Checked | null {
  const c = checkMemory(seed, answers);
  if (!c) return null;
  const s = scoreMemory(c.parts);
  return {
    score: s.score, percentile: s.percentile, minMs: c.minMs,
    parts: s.parts.map(({ title, value, percentile, typical }) => ({ title, value, percentile, typical })),
    details: { trials: c.parts.map((x) => ({ part: x.part, trials: x.trials })) },
  };
}

/** The checker for each game that's built. */
export const ENGINES: Partial<Record<GameSlug, (seed: string, answers: unknown) => Checked | null>> = {
  memory,
  reaction: checkReaction,
  focus: (seed, answers) => checkFocus(seed, answers),
  iq: checkIQ,
  "brain-age": checkBrainAge,
};
