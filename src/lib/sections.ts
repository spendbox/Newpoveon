/**
 * The check in sections: people answer one section at a time (About you first) and come back for
 * the rest whenever they like. Pure functions.
 */
import { chapterOf, CHAPTERS, minutesLeft, type ChapterKey } from "./chapters";
import { EXTENDED_MIN_AGE } from "@/config/site";
import { WHO_MAX_AGE } from "./scoring/who-cvd";
import { type Answers, ageOf, visibleQuestions } from "./questions";

/** Where each section of the check stands, so people can answer one at a time and come back later. */
export type SectionState = {
  key: ChapterKey; title: string; index: number;
  total: number; answered: number; done: boolean; started: boolean;
  /** About how long the rest of this section takes. */
  minutes: number;
};

const answered = (a: Answers, id: string) => {
  const v = a[id];
  return v !== undefined && !(Array.isArray(v) && v.length === 0);
};

export function sectionStates(a: Answers): SectionState[] {
  const list = visibleQuestions(a);
  return CHAPTERS.map((c, index) => {
    const qs = list.filter((q) => chapterOf(q.topic) === index);
    const n = qs.filter((q) => answered(a, q.id)).length;
    return { key: c.key, title: c.title, index, total: qs.length, answered: n, done: qs.length > 0 && n === qs.length, started: n > 0, minutes: minutesLeft(qs.length - n) };
  });
}

/** The next section to answer: the first that isn't done ("About you" always comes first). */
export function nextSection(states: SectionState[]): SectionState | null {
  return states.find((s) => !s.done) ?? null;
}

/**
 * What a finished section has worked out, named but not shown: "Your heart age". The results
 * themselves stay locked until the end, so this only builds curiosity. Never a number.
 */
export function sectionTeaser(key: ChapterKey, a: Answers): string[] {
  const age = ageOf(a);
  switch (key) {
    case "you": return ["Your body shape score"];
    case "heart": {
      const heartAge = a.cvd_history !== "yes" && a.bp_known === "yes" && age !== null && age >= EXTENDED_MIN_AGE && age <= WHO_MAX_AGE;
      return [heartAge ? "Your heart age" : "Your blood pressure check", a.diabetes_dx === "yes" ? "Your kidney risk" : "Your diabetes risk", "The check-ups you're due"];
    }
    case "day": return ["Your activity score", ...(a.drinks === "yes" ? ["Your drinking check"] : [])];
    case "nights": return ["Your sleep score", ...(a.snore === "yes" || a.snore === "unsure" ? ["Your snoring check"] : [])];
    case "mind": return ["Your wellbeing score out of 100", "Your mood and stress check"];
  }
}
