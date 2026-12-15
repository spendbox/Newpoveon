/**
 * The one checklist on Home, worked out for a whole week (pure, so it can be tested).
 *
 * What goes in it:
 *  - Dr Pove's plan from calls: "every day" items on each day of the plan, one-off items on their day.
 *  - Daily cards, but only once the person has talked to Dr Pove.
 *  - Check-ins on the day they're due (and done ones on the day they were done).
 *  - Pending tests, things they asked Dr Pove to do, and family to-dos, in "This week".
 *  - Before the first call: one item to talk to Dr Pove, who builds the plan.
 */

export type ItemKind = "pove" | "card" | "checkin" | "test" | "family" | "start" | "request";
/** task: ticked on the server (Dr Pove's items). test: ticking marks a test as done. card: ticked on this phone. link: opens a page. */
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

export function buildWeek(x: ChecklistInput): Week {
  const { today } = x;
  // Tests the person has ticked off (kept as tasks with the test's id in ref).
  const testsDone = new Set(x.tasks.filter((t) => t.source === "test" && t.ref && t.done_at).map((t) => t.ref!));
  const visible = x.tasks.filter((t) => !(t.source === "test" && t.ref)); // the "done" marks themselves aren't shown
  const usedTool = (t: TaskRow, day: string) => { const slug = toolOf(t.href); return !!slug && (x.toolDays?.[day] ?? []).includes(slug); };

  const days = x.days.map((day) => {
    const items: ChecklistItem[] = [];
    if (!x.hasTalked && day === today) {
      items.push({ key: "start", kind: "start", act: "link", title: "Talk to Dr Pove to build your plan", why: "He reads your health check first, then puts your plan here.", href: "/account/dr-pove", done: false });
    }
    for (const t of visible) {
      if (t.repeat === "week") continue;
      if (t.repeat === "daily") {
        if (day >= t.start_day && day <= t.end_day) items.push(taskItem(t, day, (t.done_days ?? []).includes(day) || usedTool(t, day)));
        continue;
      }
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
    if (x.hasTalked) {
      for (const c of x.cardsByDay[day] ?? []) items.push({ key: `card:${c.id}:${day}`, kind: "card", act: "card", title: c.title, cardId: c.id, cardKind: c.kind, why: c.why, done: false });
    }
    return { day, items };
  });

  const week: ChecklistItem[] = [];
  const weekStart = x.days[0], weekEnd = x.days[x.days.length - 1];
  for (const t of visible) {
    if (t.repeat !== "week") continue;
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
  return { today, days, week };
}
