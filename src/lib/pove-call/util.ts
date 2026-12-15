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
  /** Things the patient asked for that the app can't do by itself (for example deleting something). */
  requests?: { title: string; link: string }[];
  /** Tests Dr Pove suggested on the call, for the Tests page and checklist. */
  suggested_tests?: { name: string; why: string }[];
  /** Health check answers to change, as Dr Pove heard them. */
  answer_updates?: { question_id: string; answer: string }[];
  /** What was actually done after the call, in plain words (shown on the summary). */
  done_after?: string[];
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

export const POVE_GREETING = "Hello, I'm Dr Pove, an AI doctor model, trained to take your history and give you health guidance. I'm not a human doctor and I can't examine you, so I'll tell you if you need to see one. Our calls help me keep improving. If this is an emergency, hang up and call 112 now. What's bothering you today? Or ask me about your health check.";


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

/* Picking a call up again. Every call is a full CALL_MINUTES. If it ends early, the time left is kept
 * and the patient can carry on the same call, free, within RESUME_DAYS. */
export const CALL_MINUTES = 15;
export const RESUME_DAYS = 7;
const MIN_LEFT = 60; // less than a minute left isn't worth offering
const STALE = 5 * 60_000; // an open call nobody has spoken on for 5 minutes counts as stopped

type CallTime = { status: string; minutes: number; started_at: string | null; ended_at: string | null; transcript: Turn[]; credit?: boolean };
const lastAt = (t: Turn[]) => Math.max(0, ...t.map((x) => Date.parse(x.at) || 0));

/** Seconds of the call used so far: from the start to the last thing said (a minute after it at most). */
export function usedSeconds(c: CallTime, now = Date.now()): number {
  if (!c.started_at) return 0;
  const start = Date.parse(c.started_at);
  const stop = Math.min(c.ended_at ? Date.parse(c.ended_at) : now, (lastAt(c.transcript) || start) + 60_000, now);
  return Math.min(c.minutes * 60, Math.max(0, Math.round((stop - start) / 1000)));
}

/**
 * Seconds a stopped call still has, if it can be picked up again; otherwise null. A call paid from
 * call time (`credit`) can go on for as long as the person has call time left (`balance`).
 */
export function resumeLeft(c: CallTime, now = Date.now(), balance?: number | null): number | null {
  const enough = (n: number) => (n >= MIN_LEFT ? n : null);
  if (c.status === "paid") return enough(c.credit ? balance ?? 0 : c.minutes * 60); // never started
  const stopped = c.status === "ended" || (c.status === "active" && now - lastAt(c.transcript) > STALE);
  if (!stopped || !c.started_at || !c.transcript.some((x) => x.role === "user")) return null;
  if (now - (lastAt(c.transcript) || Date.parse(c.started_at)) > RESUME_DAYS * 86_400_000) return null;
  return enough(c.credit ? balance ?? 0 : c.minutes * 60 - usedSeconds(c, now));
}

/* Call time: bought in blocks of 15 minutes, used minute by minute, and what's left stays. */
export const BLOCK_MINUTES = 15;
export const TOPUP_BLOCKS = [1, 2, 4] as const;
export const blockLabel = (blocks: number) => (blocks * BLOCK_MINUTES >= 60 && (blocks * BLOCK_MINUTES) % 60 === 0 ? `${(blocks * BLOCK_MINUTES) / 60} hour${blocks * BLOCK_MINUTES === 60 ? "" : "s"}` : `${blocks * BLOCK_MINUTES} minutes`);
/** "23 minutes" / "1 hour 5 minutes" / "40 seconds" */
export function timeText(secs: number): string {
  const m = Math.floor(Math.max(0, secs) / 60);
  if (m < 1) return `${Math.max(0, Math.round(secs))} seconds`;
  const h = Math.floor(m / 60), r = m % 60;
  const mins = `${r} minute${r === 1 ? "" : "s"}`;
  return h ? `${h} hour${h === 1 ? "" : "s"}${r ? ` ${mins}` : ""}` : mins;
}

export const WELCOME_BACK = "Welcome back.";
export const isWelcomeBack = (t: string | undefined) => !!t?.startsWith(WELCOME_BACK);
/** When the call's clock counts from. Just picked up again (welcome back is the last thing said), the
 * clock waits for the patient: the time since "Continue" was tapped doesn't count. */
export function clockStart(startedAt: string | null, transcript: Turn[], now = Date.now()): string | null {
  const back = transcript[transcript.length - 1];
  if (!startedAt || !isWelcomeBack(back?.text)) return startedAt;
  return new Date(Date.parse(startedAt) + Math.max(0, now - Date.parse(back.at))).toISOString();
}

/** What Dr Pove says when a stopped call is picked up again. */
export const welcomeBackLine = (secs: number) => {
  const m = Math.max(1, Math.floor(secs / 60));
  return `${WELCOME_BACK} Let's carry on from where we stopped. You have about ${m} minute${m === 1 ? "" : "s"} left on this call. How are things now, and what would you like to ask?`;
};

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
    if (r?.title?.trim()) out.push({ title: r.title.trim(), detail: "You asked Dr Pove for this on your call.", href: link(r.link), person: null, repeat: "week", source: "request" });
  }
  for (const t of Array.isArray(s.suggested_tests) ? s.suggested_tests.slice(0, 4) : []) {
    if (t?.name?.trim()) out.push({ title: t.name.trim(), detail: t.why?.trim() || null, href: "/account/tests", person: null, repeat: "week", source: "test" });
  }
  return out;
}
