/** Pure helpers for Dr Pove calls (no database), so they can be tested. */
export type Role = "user" | "assistant";
export interface Turn { role: Role; text: string; at: string }
export type SeeDoctor = "emergency" | "soon" | "routine" | "not_needed";

export interface Summary {
  headline: string;
  told_me: string[];
  may_be: string[];
  can_do: string[];
  warning_signs: string[];
  /** Tests a doctor may consider (older calls don't have this). */
  tests?: string[];
  see_doctor: SeeDoctor;
  see_doctor_reason: string;
  questions_for_doctor: string[];
  /** The checklist for the days after the call (older calls don't have this). */
  plan?: PlanItem[];
  /** How many days the plan runs, 1 to 14. */
  plan_days?: number;
  /** Ticked items: "o3" for a one-off item, "d1:2026-12-15" for a daily item on that day. */
  plan_done?: string[];
}

/** today: once, as soon as possible. daily: every day of the plan. this_week: once, in the next few days. */
export type PlanWhen = "today" | "daily" | "this_week";
export interface PlanItem { task: string; when: PlanWhen }
export interface PlanRow { key: string; task: string; when: PlanWhen; done: boolean }
export interface PlanView { day: number; days: number; today: PlanRow[]; week: PlanRow[]; done: number; total: number }

const DAY_MS = 86_400_000;
const lagos = (d: Date) => new Date(d.getTime() + 3_600_000).toISOString().slice(0, 10);
const mentionsDoctor = (t: string) => /doctor|clinic|hospital|112/i.test(t);

/** The plan's items. Calls from before plans existed get one from "What you can do", plus the doctor step. */
export function planItems(s: Summary, seeDoctor: SeeDoctor | null): PlanItem[] {
  const ok = (x: PlanItem) => x && typeof x.task === "string" && x.task.trim() && ["today", "daily", "this_week"].includes(x.when);
  let items: PlanItem[] = Array.isArray(s.plan) ? s.plan.filter(ok).slice(0, 8) : [];
  if (!items.length) {
    items = s.can_do.slice(0, 4).map((task) => ({ task, when: "daily" as const }));
    const sd = seeDoctor ?? s.see_doctor;
    if (!items.some((x) => mentionsDoctor(x.task))) {
      if (sd === "emergency") items.unshift({ task: "Go to hospital or call 112 now", when: "today" });
      else if (sd === "soon") items.unshift({ task: "See a doctor today or tomorrow", when: "today" });
      else if (sd === "routine") items.unshift({ task: "Book a visit to a doctor", when: "this_week" });
    }
  }
  return items;
}

/** What the checklist shows on `now`, or null once the plan has run its days. Exported for tests. */
export function planView(s: Summary, seeDoctor: SeeDoctor | null, endedAt: string, now = new Date(), keepOld = false): PlanView | null {
  const items = planItems(s, seeDoctor);
  if (!items.length) return null;
  const days = Math.min(14, Math.max(1, Math.round(Number(s.plan_days) || 7)));
  const start = lagos(new Date(endedAt)), today = lagos(now);
  const day = Math.floor((Date.parse(today) - Date.parse(start)) / DAY_MS) + 1;
  if (!keepOld && (day < 1 || day > days)) return null;
  const doneSet = new Set(Array.isArray(s.plan_done) ? s.plan_done : []);
  const rows = items.map((x, i): PlanRow => {
    const key = x.when === "daily" ? `d${i}:${today}` : `o${i}`;
    return { key, task: x.task, when: x.when, done: doneSet.has(key) };
  });
  const todayRows = rows.filter((r) => r.when !== "this_week");
  const week = rows.filter((r) => r.when === "this_week");
  return { day: Math.min(Math.max(day, 1), days), days, today: todayRows, week, done: rows.filter((r) => r.done).length, total: rows.length };
}

/** A tick key we accept from the phone. */
export const PLAN_KEY = /^(o\d{1,2}|d\d{1,2}:\d{4}-\d{2}-\d{2})$/;

export const SEE_DOCTOR: Record<SeeDoctor, { label: string; tone: "act" | "check" | "good" }> = {
  emergency: { label: "Get help now: call 112 or go to the nearest hospital", tone: "act" },
  soon: { label: "See a doctor urgently: today or within a day", tone: "check" },
  routine: { label: "Book a routine visit with a doctor", tone: "check" },
  not_needed: { label: "No doctor visit needed right now, if things stay as they are", tone: "good" },
};

export const POVE_GREETING = "Hello, I'm Dr Pove, an AI doctor model, trained to take your history and give you health guidance. I'm not a human doctor and I can't examine you, so I'll tell you if you need to see one. Our calls help me keep improving. If this is an emergency, hang up and call 112 now. What's bothering you today? Or ask me about your health check.";

/** Short sounds Dr Pove makes the moment someone stops talking, so the call never feels silent while he thinks. */
export const POVE_ACKS = ["Okay.", "Mm-hmm.", "I see.", "Alright.", "Right."] as const;

/** How Dr Pove's voice should say things: 112 is "one one two", Poveon is "Pov-eon". */
export const forSpeech = (t: string) => t.replace(/\b112\b/g, "one-one-two").replace(/Poveon/g, "Pov-eon");

export const MAX_TURNS = 60;
export const cleanUtterance = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 1200);

/** Seconds left, counting a short grace period at the end so a reply in progress isn't cut off. */
export function secondsLeft(startedAt: string | null, minutes: number, now = Date.now()): number {
  if (!startedAt) return minutes * 60;
  return Math.max(0, Math.round((new Date(startedAt).getTime() + minutes * 60_000 - now) / 1000));
}
export const expired = (startedAt: string | null, minutes: number, now = Date.now()) => !!startedAt && now > new Date(startedAt).getTime() + minutes * 60_000 + 60_000;

export const asSummary = (x: unknown): Summary | null => {
  const s = x as Summary | null;
  return s && typeof s === "object" && typeof s.headline === "string" && Array.isArray(s.told_me) ? s : null;
};

/** Take whole sentences off the front of `buf` (the rest is still arriving). With `all`, take everything. Exported for tests. */
export function takeSentences(buf: string, all = false): { out: string[]; rest: string } {
  const out: string[] = [];
  let rest = buf;
  // A sentence ends at . ! ? or … followed by a space and more words. One-word bits ("Okay.") join the next.
  const ends = /[.!?…]\s+(?=\S)/g;
  let from = 0, m: RegExpExecArray | null;
  while ((m = ends.exec(rest))) {
    const piece = rest.slice(from, m.index + 1).trim();
    if (piece.split(/\s+/).length < 2) continue;
    out.push(piece);
    from = m.index + m[0].length;
  }
  rest = rest.slice(from);
  if (all && rest.trim()) { out.push(rest.trim()); rest = ""; }
  return { out, rest };
}
