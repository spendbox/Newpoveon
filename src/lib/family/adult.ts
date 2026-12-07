/**
 * The adult health check, done for a family member. Same validated questions as the main check.
 *
 * Three ways to do it:
 *  - together: sit with them and answer side by side.
 *  - link: send them a private link and they answer on their own phone.
 *  - proxy: answer for them. Questions about how someone feels inside (wellbeing, mood, worry)
 *    can only be answered by the person, so they're left out.
 *
 * Wellbeing, mood and worry results are only ever shown to the person who answered them, on their
 * own screen. They are never saved to the family record.
 */
import { pruneAnswers, sanitizeAnswers, visibleQuestions, type Answers, type Question } from "@/lib/questions";
import { computeResults, type Results } from "@/lib/scoring/results";
import type { EntryMode, Member } from "./members";

export const SELF_REPORT_TOPICS = new Set(["Wellbeing", "Mood", "Worry"]);
const PRIVATE_CARDS = new Set(["wellbeing", "mood", "anxiety"]);

/** Questions to ask, in order. Date of birth and sex come from their profile, so they're skipped. */
export function adultQuestions(a: Answers, mode: EntryMode): Question[] {
  return visibleQuestions(a).filter((q) => q.id !== "dob" && q.id !== "sex" && (mode !== "proxy" || !SELF_REPORT_TOPICS.has(q.topic)));
}

export function withProfile(a: Answers, m: Pick<Member, "dob" | "sex">): Answers {
  return pruneAnswers({ ...a, dob: m.dob, sex: m.sex });
}

export function adultComplete(a: Answers, mode: EntryMode): boolean {
  return adultQuestions(a, mode).every((q) => a[q.id] !== undefined);
}

/** Drop answers that shouldn't be kept for this mode, then work out results. */
export function scoreAdult(raw: unknown, m: Pick<Member, "dob" | "sex">, mode: EntryMode): { answers: Answers; results: Results; saved: Answers; savedResults: Results } | null {
  let answers = withProfile(sanitizeAnswers({ ...(raw as object), dob: m.dob, sex: m.sex }), m);
  if (mode === "proxy") answers = Object.fromEntries(Object.entries(answers).filter(([k]) => !/^(who|phq|gad)\d$/.test(k)));
  if (!adultComplete(answers, mode)) return null;
  const results = computeResults(answers);
  if (mode === "proxy") {
    results.cards = results.cards.filter((c) => !PRIVATE_CARDS.has(c.id));
    results.wellbeing = null;
    results.selfHarmFlag = false;
  }
  // What goes into the family record: never feelings answers or their results.
  const saved = Object.fromEntries(Object.entries(answers).filter(([k]) => !/^(who|phq|gad)\d$/.test(k)));
  const savedResults: Results = { ...results, cards: results.cards.filter((c) => !PRIVATE_CARDS.has(c.id)), wellbeing: null, selfHarmFlag: false };
  return { answers, results, saved, savedResults };
}
