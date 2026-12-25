import voiceClips from "@/lib/voice/dr-pove-voice.json";
/** Pure helpers for Pove calls (no database), so they can be tested. */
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
  /** Things the patient asked for that the app can't do by itself (for example deleting something). */
  requests?: { title: string; link: string }[];
  /** Tests Pove suggested on the call, for the Tests page and checklist. */
  suggested_tests?: { name: string; why: string }[];
  /** Health check answers to change, as Pove heard them. */
  answer_updates?: { question_id: string; answer: string }[];
  /** What was actually done after the call, in plain words (shown on the summary). */
  done_after?: string[];
  /** Loved ones the call was about who aren't in My family yet: offered on the summary, saved only once the patient confirms. */
  new_people?: NewPerson[];
  /** What Pove heard about the person any medicines are for (see meds/safety). */
  med_facts?: import("@/lib/meds/safety").HeardFacts;
  /** Over-the-counter medicines Pove suggested, before the safety checks. */
  medicines?: { slug: string; reason: string }[];
  /** Notes from a basic review of medicines they already take. */
  med_review?: string[];
  /** The medicine plan that was sent, once checked: its id and what passed. */
  med_plan?: { id: string | null; person: string; items: { name: string; dose: string }[]; left_out: number };
}

export const PERSON_RELATIONS = ["mother", "father", "child", "spouse", "grandparent", "sibling", "other"] as const;
/** Someone the call was about, as Pove heard them. `saved_id` is set once they're saved to My family. */
export interface NewPerson {
  name: string;
  relation: (typeof PERSON_RELATIONS)[number];
  sex: "male" | "female" | "unknown";
  /** Whole years, or -1 if not said. */
  age_years: number;
  /** One of the patient's families that fits them, or "". */
  family: string;
  saved_id?: string;
}

const firstWord = (s: string) => s.trim().split(/\s+/)[0]?.toLowerCase() ?? "";

/**
 * Tidy the people Pove heard about: a real first name, a known relation, a sensible age, at most 3,
 * and nobody already in My family (same first name). Exported for tests.
 */
export function cleanNewPeople(raw: unknown, existingNames: string[] = []): NewPerson[] {
  if (!Array.isArray(raw)) return [];
  const taken = new Set(existingNames.map(firstWord));
  const out: NewPerson[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const r = x as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.replace(/[^\p{L}\p{M}' -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40) : "";
    if (name.length < 2 || taken.has(firstWord(name))) continue;
    const relation = PERSON_RELATIONS.includes(r.relation as NewPerson["relation"]) ? (r.relation as NewPerson["relation"]) : "other";
    const sex = r.sex === "male" || r.sex === "female" ? r.sex : "unknown";
    const age = Number.isInteger(r.age_years) && (r.age_years as number) >= 0 && (r.age_years as number) <= 110 ? (r.age_years as number) : -1;
    const family = typeof r.family === "string" ? r.family.trim().slice(0, 60) : "";
    taken.add(firstWord(name));
    out.push({ name, relation, sex, age_years: age, family, ...(typeof r.saved_id === "string" ? { saved_id: r.saved_id } : {}) });
    if (out.length >= 3) break;
  }
  return out;
}

/** A first guess at a date of birth from an age in years (the middle of that year), or "" if unknown. YYYY-MM-DD. */
export function guessDob(ageYears: number, today: Date = new Date()): string {
  if (!(ageYears >= 1)) return "";
  const y = today.getFullYear() - ageYears - (today.getMonth() < 6 ? 1 : 0);
  return `${y}-07-01`;
}

/** today: once, as soon as possible. daily: every day of the plan. this_week: once, in the next few days. */
export type PlanWhen = "today" | "daily" | "this_week";
export interface PlanItem { task: string; when: PlanWhen; person?: string; why?: string; how?: string; tool?: string }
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

export const POVE_GREETING = "Hello, I'm Pove, an AI health assistant, trained to take your history and give you health guidance. I'm not a human doctor and I can't examine you, so I'll tell you if you need to see one. A real doctor on the Poveon team reviews every call. Our calls help me keep improving. If this is an emergency, hang up and call 112 now. What's bothering you today? Or ask me about your health check.";
/** For someone who isn't logged in: Pove doesn't know them yet, so he asks their name. Recorded as guest-greeting.mp3. */
export const POVE_GUEST_GREETING = voiceClips.guestGreeting;

/* Text chat. A chat uses a fixed number of minutes (set in Admin), however long it lasts, until Pove
 * gives his advice. It stays open while the patient keeps typing, up to a day, with a message limit. */
export const DEFAULT_CHAT_MINUTES = 3;
/** The most messages the patient can send in one chat. */
export const CHAT_MAX_MESSAGES = 40;
/** A chat is open for a day at most (kept in `minutes`, so the usual time checks work). */
export const CHAT_WINDOW_MINUTES = 24 * 60;
/** A chat nobody has typed in for this long is finished, and the plan is written. */
export const CHAT_QUIET_MINUTES = 60;
export const POVE_CHAT_GREETING = "Hello, I'm Pove, an AI health assistant. I'll ask you some questions, then tell you what may be going on and what to do next. I'm not a human doctor and I can't examine you, but a real doctor on the Poveon team reviews every chat. If this is an emergency, call 112 now. What's bothering you today?";
export const POVE_GUEST_CHAT_GREETING = "Hello, I'm Pove, an AI health assistant. I'll ask you some questions, then tell you what may be going on and what to do next. I'm not a human doctor and I can't examine you, but a real doctor on the Poveon team reviews every chat. If this is an emergency, call 112 now. First, what's your first name, and is this chat about you or someone else?";
/** Messages the patient has sent in a chat. */
export const userMessages = (t: Turn[]) => (t ?? []).filter((x) => x.role === "user").length;
/** Minutes one chat uses: a whole number from 0 to 60. */
export const chatMinutes = (x: unknown) => {
  const n = Math.round(Number(x));
  return Number.isFinite(n) ? Math.min(60, Math.max(0, n)) : DEFAULT_CHAT_MINUTES;
};


/** How Pove's voice should say things: 112 is "one one two", Poveon is "Pov-eon". */
export const forSpeech = (t: string) => t.replace(/\b112\b/g, "one-one-two").replace(/Poveon/g, "Pov-eon");

export const MAX_TURNS = 60;
export const cleanUtterance = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 1200);

/** Seconds left, counting a short grace period at the end so a reply in progress isn't cut off. */
export function secondsLeft(startedAt: string | null, minutes: number, now = Date.now()): number {
  if (!startedAt) return minutes * 60;
  return Math.max(0, Math.round((new Date(startedAt).getTime() + minutes * 60_000 - now) / 1000));
}
export const expired = (startedAt: string | null, minutes: number, now = Date.now()) => !!startedAt && now > new Date(startedAt).getTime() + minutes * 60_000 + 60_000;

/* Call time. A free call (price 0) is CALL_MINUTES long. Otherwise people top up minutes, as many as
 * they like from MIN_TOPUP, and calls use them as they talk: what's left stays for next time. */
export const CALL_MINUTES = 15;
export const MIN_TOPUP = 5;
export const MAX_TOPUP = 60;
export const DEFAULT_MINUTE_PRICE = 150;

type CallTime = { status: string; minutes: number; started_at: string | null; ended_at: string | null; transcript: Turn[] };
const lastAt = (t: Turn[]) => Math.max(0, ...t.map((x) => Date.parse(x.at) || 0));

/** Seconds of the call used so far: from the start to the last thing said (a minute after it at most). */
export function usedSeconds(c: CallTime, now = Date.now()): number {
  if (!c.started_at) return 0;
  const start = Date.parse(c.started_at);
  const stop = Math.min(c.ended_at ? Date.parse(c.ended_at) : now, (lastAt(c.transcript) || start) + 60_000, now);
  return Math.min(c.minutes * 60, Math.max(0, Math.round((stop - start) / 1000)));
}

/** Minutes to buy: a whole number from MIN_TOPUP to MAX_TOPUP, or null. */
export const topupMinutes = (x: unknown): number | null => {
  const n = Number(x);
  return Number.isInteger(n) && n >= MIN_TOPUP && n <= MAX_TOPUP ? n : null;
};

/** Whole minutes left, as shown: 12 minutes 50 seconds is 12. */
export const minutesLeft = (secs: number) => Math.max(0, Math.floor(secs / 60));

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
    if (/\b(?:Dr|Mr|Mrs|Ms|Prof|St)\.$/i.test(rest.slice(0, m.index + 1))) continue; // "Pove" is not a sentence end
    const piece = rest.slice(from, m.index + 1).trim();
    if (piece.split(/\s+/).length < 2) continue;
    out.push(piece);
    from = m.index + m[0].length;
  }
  rest = rest.slice(from);
  if (all && rest.trim()) { out.push(rest.trim()); rest = ""; }
  return { out, rest };
}

/** Pages a request or a plan item can link to. */
export const APP_LINKS = ["none", "/account/edit", "/account/settings", "/account/results", "/account/progress", "/account/tests", "/account/families", "/account/plan", "/account/dr-pove", "/account/dr-pove#past", "/doctor"] as const;
export type AppLink = (typeof APP_LINKS)[number];

export type TaskDraft = { title: string; body?: string | null; detail: string | null; href: string | null; person: string | null; repeat: "once" | "daily" | "week"; source: "call" | "request" | "test" };

/** What a call adds to the checklist: the plan, the patient's requests, and suggested tests. Exported for tests. */
export function tasksFromSummary(s: Summary, seeDoctor: SeeDoctor | null): TaskDraft[] {
  const link = (l: unknown) => (typeof l === "string" && l !== "none" && (APP_LINKS as readonly string[]).includes(l) ? l : null);
  const signs = Array.isArray(s.warning_signs) ? s.warning_signs.filter(Boolean) : [];
  const out: TaskDraft[] = planItems(s, seeDoctor).map((p) => ({
    title: p.task.trim(),
    // What exactly to do. "Watch for warning signs" always lists the signs themselves.
    body: p.how?.trim() || (/warning|sign|watch for/i.test(p.task) && signs.length ? `Go to hospital or call 112 straight away if you notice: ${signs.join("; ")}.` : null),
    detail: p.why?.trim() || null, href: p.tool && /^[a-z-]{2,30}$/.test(p.tool) && p.tool !== "none" ? `/tools/${p.tool}` : null, person: p.person?.trim() || null,
    repeat: p.when === "daily" ? "daily" : p.when === "today" ? "once" : "week", source: "call",
  }));
  for (const r of Array.isArray(s.requests) ? s.requests.slice(0, 5) : []) {
    if (r?.title?.trim()) out.push({ title: r.title.trim(), detail: "You asked Pove for this on your call.", href: link(r.link), person: null, repeat: "week", source: "request" });
  }
  for (const t of Array.isArray(s.suggested_tests) ? s.suggested_tests.slice(0, 4) : []) {
    if (t?.name?.trim()) out.push({ title: t.name.trim(), detail: t.why?.trim() || null, href: "/account/tests", person: null, repeat: "week", source: "test" });
  }
  return out;
}
