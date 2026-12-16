/**
 * Check-ins: short sections of the questionnaire people re-answer on their own schedule, so their
 * scores can be recalculated and their trends grow between full checks.
 *  - Wellbeing (WHO-5) asks about the last 2 weeks, so it's due every 14 days.
 *  - Blood pressure and weight: every 14 days if they need watching, otherwise monthly.
 *  - Mood and worry (PHQ / GAD) also ask about the last 2 weeks: every 14 days if they need watching, otherwise monthly.
 * Each check-in is saved as a new history entry, tagged in its consent line, so we know when each was last done.
 */
import { visibleQuestions, type Answers, type Question } from "@/lib/questions";
import type { Profile } from "@/lib/cards/types";

export type CheckinId = "wellbeing" | "bp" | "weight" | "mood";
export const CHECKIN_IDS: CheckinId[] = ["wellbeing", "bp", "weight", "mood"];

export const CHECKINS: Record<CheckinId, { title: string; blurb: string; minutes: number; icon: "sun" | "gauge" | "scale" | "mind"; inSection: (q: Question) => boolean; every: (p: Profile) => number }> = {
  wellbeing: {
    title: "Wellbeing (last 2 weeks)", blurb: "5 quick questions about how you've felt.", minutes: 1, icon: "sun",
    inSection: (q) => q.topic === "Wellbeing", every: () => 14,
  },
  bp: {
    title: "Blood pressure", blurb: "Add your newest reading from a pharmacy, clinic or home monitor.", minutes: 1, icon: "gauge",
    inSection: (q) => q.id === "bp_known" || q.id === "bp", every: (p) => (p.flags.has("bp") ? 14 : 30),
  },
  weight: {
    title: "Weight and waist", blurb: "Step on a scale and measure your waist.", minutes: 2, icon: "scale",
    inSection: (q) => q.id === "weight" || q.id === "waist", every: (p) => (p.flags.has("weight") ? 14 : 30),
  },
  mood: {
    title: "Mood and worry (last 2 weeks)", blurb: "A few questions about low mood and worry.", minutes: 2, icon: "mind",
    inSection: (q) => q.topic === "Mood" || q.topic === "Worry", every: (p) => (p.flags.has("mood") || p.flags.has("worry") ? 14 : 30),
  },
};

export const isCheckinId = (x: unknown): x is CheckinId => typeof x === "string" && (CHECKIN_IDS as string[]).includes(x);

/** The tag added to a check-in's consent line, and how to read it back. */
export const checkinTag = (id: CheckinId) => ` [check-in:${id}]`;
const tagOf = (consent: string | null | undefined): CheckinId | "edit" | "full" => {
  const m = consent?.match(/\[check-in:(\w+)\]/);
  if (m && isCheckinId(m[1])) return m[1];
  return consent?.includes("(updated from account)") || consent?.includes("(updated by Dr. Pove)") ? "edit" : "full";
};

/** The questions in a section, given the rest of the person's answers (follow-up questions included). */
export function sectionQuestions(id: CheckinId, a: Answers): Question[] {
  return visibleQuestions(a).filter(CHECKINS[id].inSection);
}

export type HistoryRow = { created_at: string; consent_text?: string | null };
export type CheckinStatus = { id: CheckinId; last: string | null; every: number; daysAgo: number | null; due: boolean; dueIn: number };

/** When each section was last answered (a full check counts for every section) and whether it's due. */
export function checkinStatus(history: HistoryRow[], p: Profile, now = new Date()): CheckinStatus[] {
  return CHECKIN_IDS.map((id) => {
    const row = history.find((h) => { const t = tagOf(h.consent_text); return t === "full" || t === id; });
    const every = CHECKINS[id].every(p);
    const daysAgo = row ? Math.floor((now.getTime() - new Date(row.created_at).getTime()) / 864e5) : null;
    const due = daysAgo === null || daysAgo >= every;
    return { id, last: row?.created_at ?? null, every, daysAgo, due, dueIn: daysAgo === null ? 0 : Math.max(0, every - daysAgo) };
  });
}
