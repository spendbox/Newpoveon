import type { Topic } from "@/lib/cards/types";

/**
 * The one checklist on Home, worked out for a whole week (pure, so it can be tested).
 *
 * What goes in it:
 *  - Dr. Pove's plan from calls: "every day" items on each day of the plan, one-off items on their day.
 *  - Daily cards, but only once the person has talked to Dr. Pove.
 *  - Check-ins on the day they're due (and done ones on the day they were done).
 *  - Pending tests, things they asked Dr. Pove to do, and family to-dos, in "This week".
 *  - Before the first call: one item to talk to Dr. Pove, who builds the plan.
 */

export type ItemKind = "pove" | "card" | "checkin" | "test" | "family" | "start" | "request";
/** task: ticked on the server (Dr. Pove's items). test: ticking marks a test as done. card: ticked on this phone. link: opens a page. */
export type ItemAct = "task" | "test" | "card" | "link";

export interface ChecklistItem {
  key: string;
  kind: ItemKind;
  act: ItemAct;
  title: string;
  href?: string;
  done: boolean;
  /** Who it's about when it isn't the patient. */
  person?: string;
  taskId?: string;
  ref?: string;
  cardId?: string;
  cardKind?: string;
  urgent?: boolean;
  /** "Every day" items show that they repeat. */
  daily?: boolean;
  /** Why it's on the list, in a few plain words. */
  why?: string;
  /** A tool in the app that does this; filling it in ticks the item off. */
  tool?: string;
  /** A short extra, like "1 minute". */
  meta?: string;
}
export interface Week { today: string; days: { day: string; items: ChecklistItem[] }[]; week: ChecklistItem[] }

export interface TaskRow {
  id: string; source: "call" | "request" | "test"; ref: string | null; title: string; detail: string | null; href: string | null; person: string | null;
  repeat: "once" | "daily" | "week"; start_day: string; end_day: string; done_at: string | null; done_days: string[] | null; call_id: string | null;
  /** What exactly to do, for Dr. Pove's everyday cards (after SQL 37). */
  body?: string | null;
}
export interface CheckinIn { id: string; title: string; minutes: number; due: boolean; dueIn: number; last: string | null }
export interface TestIn { id: string; title: string; detail: string; urgent?: boolean }
export interface FamilyIn { key: string; title: string; note?: string; href: string; person: string }
export interface CardIn { id: string; title: string; kind: string; why?: string }

export interface ChecklistInput {
  today: string;
  days: string[];
  tasks: TaskRow[];
  checkins: CheckinIn[];
  tests: TestIn[];
  family: FamilyIn[];
  hasTalked: boolean;
  cardsByDay: Record<string, CardIn[]>;
  /** Tools (by slug) the person used on each day, so items that open a tool tick themselves off. */
  toolDays?: Record<string, string[]>;
}

/** Why each check-in is worth doing. */
export const CHECKIN_WHY: Record<string, string> = {
  wellbeing: "Shows how you've really been feeling, so a dip is caught early.",
  bp: "Blood pressure rises quietly. Regular readings show where it's heading.",
  weight: "Small changes in weight and waist move your heart and sugar risk.",
  mood: "Low mood and worry are easier to help when they're caught early.",
};
/**
 * Two items that say the same thing get the same key, so nothing shows twice. Anything about calling
 * 112 or going to hospital is one item, however it's worded.
 */
export function sameKey(title: string): string {
  const t = title.toLowerCase();
  // Everything about when to get help fast is one thing: one card, never repeated.
  if (/\b112\b|hospital now|emergency|warning sign|danger sign|watch for|get help fast/.test(t)) return "emergency";
  return t.replace(/[^a-z0-9 ]+/g, " ").replace(/\b(your|the|a|an|to|for|and|of|every|each|day|daily)\b/g, " ").replace(/\s+/g, " ").trim();
}

const HELP_TITLE = "When to get help fast";

/** A card for the "Everyday cards" box: the daily cards, plus Dr. Pove's everyday advice from a call. */
export interface EverydayCard {
  id: string; kind: "habit" | "swap" | "win" | "fact" | "challenge" | "check"; topic: Topic;
  title: string; body: string; why: string; reason: string | null;
  from: "pove" | "library"; tool?: string; person?: string; until?: string;
  /** Dr. Pove's items behind this card (more than one when lines were folded together), to edit or delete. */
  taskIds?: string[];
}

/**
 * Today's everyday cards: Dr. Pove's daily advice first (with what exactly to do), then the daily
 * cards picked from their check. Duplicates are dropped. Exported for tests.
 */
export function everydayCards(tasks: TaskRow[], today: string, library: EverydayCard[], warning: Record<string, string[]> = {}): EverydayCard[] {
  const out: EverydayCard[] = [];
  const seen = new Set<string>();
  for (const t of tasks) {
    if (t.repeat !== "daily" || today < t.start_day || today > t.end_day) continue;
    const k = sameKey(t.title);
    const signs = t.call_id && /warning|sign|watch for/i.test(t.title) ? warning[t.call_id] ?? [] : [];
    const body = t.body?.trim() || (signs.length ? `Go to hospital or call 112 straight away if you notice: ${signs.join("; ")}.` : t.detail?.trim() || t.title);
    if (seen.has(k)) {
      // A second "when to get help" line: add it to the one card instead of a new card.
      const kept = out.find((c) => c.from === "pove" && sameKey(c.title) === k);
      const extra = body.replace(/\.?$/, ".");
      if (kept && k === "emergency" && !kept.body.toLowerCase().includes(extra.toLowerCase().slice(0, 30))) { kept.body = `${kept.body} ${extra}`; kept.title = HELP_TITLE; }
      if (kept && k === "emergency") kept.taskIds?.push(t.id);
      continue;
    }
    seen.add(k);
    out.push({
      id: `pove-${t.id}`, kind: k === "emergency" || signs.length ? "check" : "habit", topic: "daily", title: t.title, body,
      why: t.detail?.trim() && t.detail.trim() !== body ? t.detail.trim() : "Dr. Pove added this after your call, for the days you're getting better.",
      reason: null, from: "pove", tool: toolOf(t.href), person: t.person ?? undefined, until: t.end_day, taskIds: [t.id],
    });
  }
  // A one-off "call 112 if…" from a call folds into the same card, so it's said once.
  const help = out.find((c) => c.from === "pove" && sameKey(c.title) === "emergency");
  if (help) {
    for (const t of tasks) {
      if (t.repeat === "daily" || t.done_at || today < t.start_day || today > plusDays(t.end_day, CARRY_DAYS) || sameKey(t.title) !== "emergency") continue;
      const extra = (t.body?.trim() || t.title).replace(/\.?$/, ".");
      if (!help.body.toLowerCase().includes(extra.toLowerCase().slice(0, 30))) { help.body = `${help.body} ${extra}`; help.title = HELP_TITLE; }
      help.taskIds?.push(t.id);
    }
  }
  for (const c of library) { const k = sameKey(c.title); if (!seen.has(k)) { seen.add(k); out.push(c); } }
  return out;
}

/** The app's own tools an item can open, by link. Exported for tests. */
export const toolOf = (href: string | null | undefined) => href?.match(/^\/tools\/([a-z-]+)/)?.[1];

const DAY = 86_400_000;
export const lagosDate = (iso: string) => new Date(Date.parse(iso) + 3_600_000).toISOString().slice(0, 10);
export const plusDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** Monday to Sunday around a day. */
export function weekDays(day: string): string[] {
  const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => plusDays(day, i - dow));
}
/** A once-off item not done yet carries over to today for up to a week after its day. */
const CARRY_DAYS = 7;

function taskItem(t: TaskRow, day: string, done: boolean): ChecklistItem {
  return {
    key: t.repeat === "daily" ? `task:${t.id}:${day}` : `task:${t.id}`, kind: t.source === "request" ? "request" : t.source === "test" ? "test" : "pove", act: "task",
    title: t.title, why: t.detail ?? undefined, href: t.href ?? undefined, done, person: t.person ?? undefined, taskId: t.id, daily: t.repeat === "daily", tool: toolOf(t.href),
  };
}

/** Keep the first of any items that say the same thing (a done one wins, so ticks aren't lost). */
function unique(items: ChecklistItem[]): ChecklistItem[] {
  const byKey = new Map<string, ChecklistItem>();
  for (const it of items) {
    const k = sameKey(it.title);
    const had = byKey.get(k);
    if (!had || (it.done && !had.done)) byKey.set(k, it);
  }
  return items.filter((it) => byKey.get(sameKey(it.title)) === it);
}

export function buildWeek(x: ChecklistInput): Week {
  const { today } = x;
  // Tests the person has ticked off (kept as tasks with the test's id in ref).
  const testsDone = new Set(x.tasks.filter((t) => t.source === "test" && t.ref && t.done_at).map((t) => t.ref!));
  const visible = x.tasks.filter((t) => !(t.source === "test" && t.ref)); // the "done" marks themselves aren't shown
  const usedTool = (t: TaskRow, day: string) => { const slug = toolOf(t.href); return !!slug && (x.toolDays?.[day] ?? []).includes(slug); };

  const days = x.days.map((day) => {
    const items: ChecklistItem[] = [];
    if (!x.hasTalked && day === today) {
      items.push({ key: "start", kind: "start", act: "link", title: "Talk to Dr. Pove to build your plan", why: "He reads your health check first, then puts your plan here.", href: "/account/dr-pove", done: false });
    }
    // "When to get help" already on an everyday card that day isn't repeated on the checklist.
    const helpCard = visible.some((t) => t.repeat === "daily" && day >= t.start_day && day <= t.end_day && sameKey(t.title) === "emergency");
    for (const t of visible) {
      // "Every day" advice isn't a to-do: it's in the Everyday cards box.
      if (t.repeat === "week" || t.repeat === "daily") continue;
      if (helpCard && !t.done_at && sameKey(t.title) === "emergency") continue;
      const doneDay = t.done_at ? lagosDate(t.done_at) : null;
      if (doneDay) { if (doneDay === day) items.push(taskItem(t, day, true)); continue; }
      const carry = day === today && today > t.start_day && today <= plusDays(t.end_day, CARRY_DAYS);
      if (day === t.start_day || carry) items.push(taskItem(t, day, day === today && usedTool(t, day)));
    }
    for (const c of x.checkins) {
      const lastDay = c.last ? lagosDate(c.last) : null;
      const dueDay = c.due ? today : plusDays(today, c.dueIn);
      const href = `/account/checkin/${c.id}`;
      const base = { key: `checkin:${c.id}:${day}`, kind: "checkin" as const, act: "link" as const, title: `${c.title} check-in`, href, why: CHECKIN_WHY[c.id], meta: `${c.minutes} min` };
      if (lastDay === day) items.push({ ...base, done: true });
      else if (dueDay === day && day >= today) items.push({ ...base, done: false });
    }
    return { day, items: unique(items) };
  });

  const week: ChecklistItem[] = [];
  const weekStart = x.days[0], weekEnd = x.days[x.days.length - 1];
  const helpToday = visible.some((t) => t.repeat === "daily" && today >= t.start_day && today <= t.end_day && sameKey(t.title) === "emergency");
  for (const t of visible) {
    if (t.repeat !== "week") continue;
    if (helpToday && !t.done_at && sameKey(t.title) === "emergency") continue;
    const doneDay = t.done_at ? lagosDate(t.done_at) : null;
    if (doneDay ? doneDay >= weekStart && doneDay <= weekEnd : t.start_day <= weekEnd) week.push(taskItem(t, today, !!doneDay));
  }
  for (const r of x.tests) {
    if (testsDone.has(r.id)) continue;
    week.push({ key: `test:${r.id}`, kind: "test", act: "test", title: r.title, why: r.detail, href: "/account/tests", ref: r.id, done: false, urgent: r.urgent });
  }
  for (const f of x.family) week.push({ key: `family:${f.key}`, kind: "family", act: "link", title: f.title, why: f.note, href: f.href, person: f.person, done: false });
  // Not done first; urgent tests at the very top.
  week.sort((a, b) => Number(a.done) - Number(b.done) || Number(!!b.urgent) - Number(!!a.urgent));
  // Nothing twice: not within the week list, and not again if it's already on today's list.
  const todayKeys = new Set((days.find((d) => d.day === today)?.items ?? []).map((i) => sameKey(i.title)));
  return { today, days, week: unique(week).filter((i) => !todayKeys.has(sameKey(i.title))) };
}
