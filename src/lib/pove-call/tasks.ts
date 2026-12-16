import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { lagosDate, plusDays, sameKey, type TaskRow } from "@/lib/checklist";

/**
 * Dr. Pove's items on the Home checklist: his plan after a call, tests he suggested, things the
 * patient asked him to do, and tests the patient has ticked off. Everything here fails softly
 * (an empty list) until SQL 35 has been run.
 */
const db = () => supabaseAdmin();
const COLS = "id, source, ref, title, detail, href, person, repeat, start_day, end_day, done_at, done_days, call_id";
const ID_OK = /^[0-9a-f-]{36}$/i;
const DAY_OK = /^\d{4}-\d{2}-\d{2}$/;

export type NewTask = { title: string; body?: string | null; detail?: string | null; href?: string | null; person?: string | null; repeat: TaskRow["repeat"]; source: TaskRow["source"]; ref?: string | null };

/** Items still relevant around this week, plus every test the patient has ticked off. */
export async function loadTasks(userId: string, today: string): Promise<TaskRow[]> {
  const since = plusDays(today, -21);
  // With the details column (SQL 37) if it's there.
  const probe = await db().from("pove_tasks").select("body").limit(1);
  const cols = probe.error ? COLS : `${COLS}, body`;
  const [recent, tests] = await Promise.all([
    db().from("pove_tasks").select(cols).eq("user_id", userId).gte("end_day", since).order("created_at").limit(300),
    db().from("pove_tasks").select(cols).eq("user_id", userId).eq("source", "test").not("ref", "is", null).not("done_at", "is", null).limit(200),
  ]);
  if (recent.error) return [];
  const seen = new Set<string>();
  return ([...(recent.data ?? []), ...(tests.data ?? [])] as unknown as TaskRow[]).filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}

/** Add items. Days: one-off items are for `start`; daily and weekly ones run until start + days - 1. */
export async function addTasks(userId: string, callId: string | null, items: NewTask[], start: string, days: number): Promise<number> {
  const span = Math.min(14, Math.max(1, Math.round(days) || 7));
  // Never the same thing twice: skip anything already on their list and still running, or repeated here.
  const open = await loadTasks(userId, start).catch(() => [] as TaskRow[]);
  // "When to get help" from a new call is always kept (new illness, new warning signs); Home shows
  // all of them as one card. Within one call there's only one: extra lines are folded into it.
  const seen = new Set(open.filter((t) => (callId && t.call_id === callId) || (!t.done_at && t.end_day >= start && !(t.source === "test" && t.ref))).map((t) => sameKey(t.title)).filter((k) => k !== "emergency"));
  const fresh: NewTask[] = [];
  for (const t of items) {
    const k = sameKey(t.title ?? "");
    if (!k) continue;
    if (k === "emergency") {
      const first = fresh.find((x) => sameKey(x.title) === "emergency");
      if (first) {
        const extra = (t.body?.trim() || t.title.trim()).replace(/\.?$/, ".");
        first.body = `${(first.body?.trim() || first.title.trim()).replace(/\.?$/, ".")} ${extra}`;
        if (t.repeat === "daily") first.repeat = "daily";
        continue;
      }
      fresh.push({ ...t });
      continue;
    }
    if (seen.has(k)) continue;
    seen.add(k);
    fresh.push(t);
  }
  const rows = fresh.slice(0, 20).map((t) => ({
    user_id: userId, call_id: callId, source: t.source, ref: t.ref ?? null,
    title: t.title.trim().slice(0, 200), ...(t.body?.trim() ? { body: t.body.trim().slice(0, 1200) } : {}), detail: t.detail?.trim().slice(0, 400) || null, href: safeHref(t.href), person: t.person?.trim().slice(0, 60) || null,
    repeat: t.repeat, start_day: start, end_day: t.repeat === "once" ? start : plusDays(start, span - 1),
  }));
  if (!rows.length) return 0;
  let { error } = await db().from("pove_tasks").insert(rows);
  // Before SQL 37 there's no body column: save without it.
  if (error && /body/.test(error.message)) {
    const plain = rows.map((r) => { const c: Record<string, unknown> = { ...r }; delete c.body; return c; });
    ({ error } = await db().from("pove_tasks").insert(plain));
  }
  if (error) { console.error("[pove tasks]", error.message); return 0; }
  return rows.length;
}

/** Only links inside the app. */
export const safeHref = (h: string | null | undefined) => (h && /^\/[a-z0-9/_?=&#-]*$/i.test(h) && !h.startsWith("//") ? h.slice(0, 200) : null);

/** Remove a call's items nobody has ticked yet (when the call is picked up again and ends anew). */
export async function clearOpenTasksOfCall(userId: string, callId: string): Promise<void> {
  const { data } = await db().from("pove_tasks").select("id, done_days").eq("user_id", userId).eq("call_id", callId).is("done_at", null);
  const ids = ((data ?? []) as { id: string; done_days: string[] | null }[]).filter((t) => !t.done_days?.length).map((t) => t.id);
  if (ids.length) await db().from("pove_tasks").delete().eq("user_id", userId).in("id", ids);
}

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

const IDS_OK = (ids: string[]) => ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 20);

/**
 * Change an item in their own words. For everyday advice the note is what to do (body); for a
 * checklist item it's the why (detail). Lines folded into the same card (extra ids) are now in the
 * text, so they go.
 */
export async function editTasks(userId: string, idsRaw: string[], title: string, note: string): Promise<boolean> {
  const ids = IDS_OK(idsRaw);
  const t = title.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!ids.length || !t) return false;
  const { data: row } = await db().from("pove_tasks").select("repeat").eq("id", ids[0]).eq("user_id", userId).maybeSingle();
  if (!row) return false;
  const n = note.trim().slice(0, row.repeat === "daily" ? 1200 : 400) || null;
  const { error } = await db().from("pove_tasks").update(row.repeat === "daily" ? { title: t, body: n } : { title: t, detail: n }).eq("id", ids[0]).eq("user_id", userId);
  if (error) return false;
  if (ids.length > 1) await db().from("pove_tasks").delete().eq("user_id", userId).in("id", ids.slice(1));
  return true;
}

/** Remove items from their checklist or everyday cards for good. */
export async function deleteTasks(userId: string, idsRaw: string[]): Promise<boolean> {
  const ids = IDS_OK(idsRaw);
  if (!ids.length) return false;
  const { error } = await db().from("pove_tasks").delete().eq("user_id", userId).in("id", ids);
  return !error;
}
