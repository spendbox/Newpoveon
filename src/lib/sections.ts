/**
 * The check in sections: people answer one section at a time (About you first) and come back for
 * the rest whenever they like. Pure functions.
 */
import { chapterOf, CHAPTERS, minutesLeft, type ChapterKey } from "./chapters";
import { type Answers, visibleQuestions } from "./questions";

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
