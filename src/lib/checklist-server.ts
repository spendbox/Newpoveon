import "server-only";
import type { CardView } from "@/components/daily-card";
import { cardsFor } from "@/lib/cards/view";
import { liveLibrary } from "@/lib/cards/overrides";
import { profileFrom } from "@/lib/cards/pick";
import { CHECKINS, checkinStatus, type HistoryRow } from "@/lib/checkins";
import { buildWeek, everydayCards, lagosDate, toolOf, weekDays, type EverydayCard, type FamilyIn, type Week } from "@/lib/checklist";
import { lagosDay } from "@/lib/plan/engine";
import type { Answers } from "@/lib/questions";
import { goalTopics, respectKeeps } from "@/lib/rules";
import { loadPrefs } from "@/lib/rules-server";
import type { Results } from "@/lib/scoring/results";
import { supabaseAdmin } from "@/lib/supabase/server";
import { convertOldPlans } from "@/lib/pove-call/agent";
import { loadTasks, toggleTask } from "@/lib/pove-call/tasks";

/** Has this person finished at least one call with Dr. Pove? The plan and daily cards start after that. */
export async function hasTalkedToPove(userId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin().from("dr_pove_calls").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "ended");
  return !error && (count ?? 0) > 0;
}

/** Everything for the Home checklist this week. */
export async function loadWeek(userId: string, opts: {
  history: (HistoryRow & { answers: Answers; results: Results })[];
  family: FamilyIn[];
}): Promise<{ week: Week; cards: Record<string, CardView[]>; everyday: EverydayCard[] }> {
  const today = lagosDay();
  const days = weekDays(today);
  const hasTalked = await hasTalkedToPove(userId).catch(() => false);
  if (hasTalked) await convertOldPlans(userId).catch(() => undefined);
  const tasks = await loadTasks(userId, today).catch(() => []);
  // Tools used this week: an item that opens a tool ticks itself off once the tool has been filled in.
  const toolDays: Record<string, string[]> = {};
  const toolTasks = tasks.filter((t) => toolOf(t.href));
  if (toolTasks.length) {
    const { data } = await supabaseAdmin().from("tool_data").select("tool, updated_at").eq("owner_id", userId).eq("person_id", "me").gte("updated_at", `${days[0]}T00:00:00Z`).then((r) => r, () => ({ data: null }));
    for (const row of (data ?? []) as { tool: string; updated_at: string }[]) {
      const d = lagosDate(row.updated_at);
      (toolDays[d] ??= []).push(row.tool);
    }
    // Keep today's tick, so it stays ticked after the tool is used again another day.
    for (const t of toolTasks) {
      const slug = toolOf(t.href)!;
      if (!(toolDays[today] ?? []).includes(slug) || today < t.start_day || today > t.end_day) continue;
      if (t.repeat === "daily" ? !(t.done_days ?? []).includes(today) : !t.done_at) {
        if (await toggleTask(userId, t.id, today, true).catch(() => false)) {
          if (t.repeat === "daily") t.done_days = [...(t.done_days ?? []), today]; else t.done_at = new Date().toISOString();
        }
      }
    }
  }
  const latest = opts.history[0];
  const answers = (latest?.answers ?? null) as Answers | null;
  const r = latest?.results ?? null;

  const checkins = latest && r ? checkinStatus(opts.history, profileFrom(answers!, r)).map((c) => ({
    id: c.id, title: CHECKINS[c.id].title.replace(/\s*\(last 2 weeks\)/, ""), minutes: CHECKINS[c.id].minutes, due: c.due, dueIn: c.dueIn, last: c.last,
  })) : [];
  const tests = (r?.reminders ?? []).filter((x) => !x.done).map((x) => ({ id: x.id, title: x.title, detail: x.detail, urgent: x.urgent }));

  const cards: Record<string, CardView[]> = {};
  if (hasTalked && answers && r) {
    const prefs = await loadPrefs(userId).catch(() => null);
    const library = respectKeeps(await liveLibrary(), prefs?.keep);
    const focus = goalTopics(prefs?.goals);
    for (const d of days) cards[d] = cardsFor(answers, r, userId, d, library, focus).today;
  }
  // Everyday cards: Dr. Pove's everyday advice, then today's daily cards. Older advice that only says
  // "watch for warning signs" gets the signs from that call's summary.
  const oldWarn = tasks.filter((t) => t.repeat === "daily" && !t.body && t.call_id && /warning|sign|watch for/i.test(t.title)).map((t) => t.call_id!);
  const warning: Record<string, string[]> = {};
  if (oldWarn.length) {
    const { data } = await supabaseAdmin().from("dr_pove_calls").select("id, summary").in("id", [...new Set(oldWarn)]).eq("user_id", userId).then((r) => r, () => ({ data: null }));
    for (const c of (data ?? []) as { id: string; summary: { warning_signs?: string[] } | null }[]) warning[c.id] = Array.isArray(c.summary?.warning_signs) ? c.summary!.warning_signs! : [];
  }
  const library: EverydayCard[] = (cards[today] ?? []).map((c) => ({ ...c, from: "library" as const }));
  const everyday = hasTalked ? everydayCards(tasks, today, library, warning) : [];
  return { week: buildWeek({ today, days, tasks, checkins, tests, family: opts.family, hasTalked, cardsByDay: {}, toolDays }), cards, everyday };
}
