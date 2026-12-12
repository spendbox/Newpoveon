/**
 * The health check as a journey: 5 chapters, screens that group related questions, and the fun,
 * personal numbers shown between chapters (days alive, heartbeats, years asleep...). Pure functions.
 * The numbers are friendly estimates, never health risks.
 */
import type { Answers, Question, Topic } from "./questions";

export type ChapterKey = "you" | "heart" | "day" | "nights" | "mind";
export const CHAPTERS: { key: ChapterKey; title: string; topics: Topic[] }[] = [
  { key: "you", title: "About you", topics: ["About you", "Your body"] },
  { key: "heart", title: "Your heart and health", topics: ["Your heart", "Blood sugar", "Kidneys", "Check-ups", "Cancer checks"] },
  { key: "day", title: "Your day", topics: ["Moving", "Alcohol"] },
  { key: "nights", title: "Your nights", topics: ["Sleep"] },
  { key: "mind", title: "Your mind", topics: ["Wellbeing", "Mood", "Worry"] },
];

/** 0 to 4: which chapter a question belongs to. */
export function chapterOf(topic: Topic): number {
  const i = CHAPTERS.findIndex((c) => c.topics.includes(topic));
  return i < 0 ? 0 : i;
}

/** Puts questions in chapter order, keeping their order inside each chapter (so follow-up questions stay after their gates). */
export function inChapterOrder<T extends { topic: Topic }>(qs: T[]): T[] {
  return qs.map((q, i) => ({ q, i, c: chapterOf(q.topic) })).sort((x, y) => x.c - y.c || x.i - y.i).map((x) => x.q);
}

/** Screens: questions that share a `group` and sit next to each other appear on one screen. */
export function buildScreens(list: Question[]): Question[][] {
  const screens: Question[][] = [];
  for (const q of list) {
    const last = screens.at(-1);
    if (last && q.group && last[0].group === q.group && chapterOf(last[0].topic) === chapterOf(q.topic)) last.push(q);
    else screens.push([q]);
  }
  return screens;
}

/** "About 3 minutes left", from the questions still to come (about 8 seconds each). */
export function minutesLeft(questionsLeft: number): number {
  return Math.max(1, Math.ceil((questionsLeft * 8) / 60));
}

// ---------------------------------------------------------------- Personal numbers

const DAY = 864e5;
const SLEEP_HOURS: Record<string, number> = { lt6: 5.5, "6-7": 6.5, "7-9": 8, gt9: 9.5 };
const PLACES: [number, string][] = [[130, "Lagos to Ibadan"], [320, "Lagos to Benin City"], [640, "Lagos to Benin City and back"], [760, "Lagos to Abuja"]];

export type Facts = {
  days: number | null; // days alive
  hours: number | null;
  moons: number | null; // full moons seen
  birthdayIn: number | null; // days until next birthday (0 = today)
  beats: number | null; // heartbeats so far, at about 70 a minute
  breaths: number | null; // about 14 a minute
  sleepYears: number | null;
  moveHours: number | null; // hours of brisk movement a year, from their answer
  moveKm: number; // how far that is at a brisk walk (about 5 km an hour)
  place: string; // a trip that distance compares to
  active: boolean;
};

/** Days, heartbeats, breaths and so on, from date of birth and a couple of habits. Everything is "about". */
export function factsFor(a: Answers, now: Date): Facts {
  const dob = typeof a.dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.dob) ? a.dob : null;
  const born = dob ? Date.parse(`${dob}T00:00:00Z`) : NaN;
  const ms = Number.isFinite(born) ? now.getTime() - born : NaN;
  const days = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / DAY) : null;
  let birthdayIn: number | null = null;
  if (dob) {
    const [, m, d] = dob.split("-").map(Number);
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    let next = Date.UTC(now.getUTCFullYear(), m - 1, d);
    if (next < today) next = Date.UTC(now.getUTCFullYear() + 1, m - 1, d);
    birthdayIn = Math.round((next - today) / DAY);
  }
  const sleep = typeof a.sleep_hours === "string" ? SLEEP_HOURS[a.sleep_hours] : undefined;
  const perWeek = a.active_days === "5+" ? 5 : a.active_days === "2-4" ? 3 : a.active_days === "0-1" ? 0.5 : null;
  const active = a.active_days === "5+" || a.active_days === "2-4";
  // Not active yet: show what 30 minutes on 5 days a week would add up to.
  const moveHours = perWeek === null ? null : Math.round((active ? perWeek : 5) * 0.5 * 52);
  const moveKm = (moveHours ?? 130) * 5;
  const place = [...PLACES].reverse().find(([km]) => km <= moveKm)?.[1] ?? "Lagos to Ibadan";
  return {
    days,
    hours: days === null ? null : days * 24,
    moons: days === null ? null : Math.floor(days / 29.53),
    birthdayIn,
    beats: Number.isFinite(ms) && ms > 0 ? beatsAt(ms) : null,
    breaths: days === null ? null : days * 14 * 1440,
    sleepYears: days === null || sleep === undefined ? null : Math.round(((days * sleep) / 24 / 365.25) * 10) / 10,
    moveHours,
    moveKm,
    place,
    active,
  };
}

/** Heartbeats in a given time alive, at about 70 a minute. Used for the live counter too. */
export const beatsAt = (msAlive: number) => Math.floor((msAlive / 60000) * 70);

/** 1512345678 → "1,512,345,678". */
export const big = (n: number) => Math.round(n).toLocaleString("en-NG");
/** 1512345678 → "1.5 billion". */
export function words(n: number): string {
  if (n >= 1e9) return `${(Math.round(n / 1e8) / 10).toLocaleString("en-NG")} billion`;
  if (n >= 1e6) return `${Math.round(n / 1e6).toLocaleString("en-NG")} million`;
  return big(n);
}
