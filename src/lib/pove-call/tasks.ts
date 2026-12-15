import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { lagosDate, plusDays, type TaskRow } from "@/lib/checklist";

/**
 * Dr Pove's items on the Home checklist: his plan after a call, tests he suggested, things the
 * patient asked him to do, and tests the patient has ticked off. Everything here fails softly
 * (an empty list) until SQL 35 has been run.
 */
const db = () => supabaseAdmin();
const COLS = "id, source, ref, title, detail, href, person, repeat, start_day, end_day, done_at, done_days, call_id";
const ID_OK = /^[0-9a-f-]{36}$/i;
const DAY_OK = /^\d{4}-\d{2}-\d{2}$/;

export type NewTask = { title: string; detail?: string | null; href?: string | null; person?: string | null; repeat: TaskRow["repeat"]; source: TaskRow["source"]; ref?: string | null };

/** Items still relevant around this week, plus every test the patient has ticked off. */
export async function loadTasks(userId: string, today: string): Promise<TaskRow[]> {
  const since = plusDays(today, -21);
  const [recent, tests] = await Promise.all([
    db().from("pove_tasks").select(COLS).eq("user_id", userId).gte("end_day", since).order("created_at").limit(300),
    db().from("pove_tasks").select(COLS).eq("user_id", userId).eq("source", "test").not("ref", "is", null).not("done_at", "is", null).limit(200),
  ]);
  if (recent.error) return [];
  const seen = new Set<string>();
  return [...(recent.data ?? []), ...(tests.data ?? [])].filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true))) as TaskRow[];
}

/** Add items. Days: one-off items are for `start`; daily and weekly ones run until start + days - 1. */
export async function addTasks(userId: string, callId: string | null, items: NewTask[], start: string, days: number): Promise<number> {
  const span = Math.min(14, Math.max(1, Math.round(days) || 7));
  const rows = items.filter((t) => t.title?.trim()).slice(0, 20).map((t) => ({
    user_id: userId, call_id: callId, source: t.source, ref: t.ref ?? null,
    title: t.title.trim().slice(0, 200), detail: t.detail?.trim().slice(0, 400) || null, href: safeHref(t.href), person: t.person?.trim().slice(0, 60) || null,
    repeat: t.repeat, start_day: start, end_day: t.repeat === "once" ? start : plusDays(start, span - 1),
  }));
  if (!rows.length) return 0;
  const { error } = await db().from("pove_tasks").insert(rows);
  if (error) { console.error("[pove tasks]", error.message); return 0; }
  return rows.length;
}

/** Only links inside the app. */
export const safeHref = (h: string | null | undefined) => (h && /^\/[a-z0-9/_?=&#-]*$/i.test(h) && !h.startsWith("//") ? h.slice(0, 200) : null);

export async function hasTasksForCall(callId: string): Promise<boolean> {
  const { count, error } = await db().from("pove_tasks").select("id", { count: "exact", head: true }).eq("call_id", callId);
  return !error && (count ?? 0) > 0;
}

/** Tick or untick: one day of an "every day" item, or a one-off / weekly item. */
export async function toggleTask(userId: string, id: string, day: string, on: boolean): Promise<boolean> {
  if (!ID_OK.test(id) || !DAY_OK.test(day)) return false;
  const { data: t } = await db().from("pove_tasks").select("repeat, done_days").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!t) return false;
  const patch = t.repeat === "daily"
    ? { done_days: on ? [...new Set([...(t.done_days ?? []), day])] : (t.done_days ?? []).filter((d: string) => d !== day) }
    : { done_at: on ? new Date().toISOString() : null };
  const { error } = await db().from("pove_tasks").update(patch).eq("id", id).eq("user_id", userId);
  return !error;
}

/** Tick off a test from the tests list (kept as a task with the test's id), or untick it. */
export async function markTestDone(userId: string, ref: string, title: string, on: boolean): Promise<boolean> {
  if (!/^[\w:-]{1,60}$/.test(ref)) return false;
  const sb = db();
  await sb.from("pove_tasks").delete().eq("user_id", userId).eq("source", "test").eq("ref", ref);
  if (!on) return true;
  const day = lagosDate(new Date().toISOString());
  const { error } = await sb.from("pove_tasks").insert({ user_id: userId, source: "test", ref, title: title.slice(0, 200) || "Test", repeat: "once", start_day: day, end_day: day, done_at: new Date().toISOString() });
  return !error;
}
