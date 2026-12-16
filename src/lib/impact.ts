import "server-only";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

/**
 * What Dr. Pove has actually done, counted from the database: minutes of calls, checklists sent
 * (one per call with a written plan), tests he recommended and medicine plans he sent. Used on the
 * landing page (rounded down, so it never overstates) and in Admin. Nothing here is typed in by hand.
 */
export interface Impact { calls: number; minutes: number; checklists: number; tests: number; medPlans: number }
const ZERO: Impact = { calls: 0, minutes: 0, checklists: 0, tests: 0, medPlans: 0 };

const db = () => supabaseAdmin();

/** Seconds a call actually ran: what was charged, or start to end for free calls, capped at the call's length. */
export function callSeconds(c: { started_at: string | null; ended_at: string | null; charged_seconds?: number | null; minutes?: number | null }): number {
  const ran = c.started_at && c.ended_at ? Math.max(0, (Date.parse(c.ended_at) - Date.parse(c.started_at)) / 1000) : 0;
  const capped = c.minutes ? Math.min(ran, c.minutes * 60) : ran;
  return Math.max(c.charged_seconds ?? 0, capped);
}

const n = async (q: PromiseLike<{ count: number | null; error: unknown }>) => { const r = await q; return r.error ? 0 : (r.count ?? 0); };

/** Totals since a date (or ever). */
export async function impact(since?: Date): Promise<Impact> {
  if (!supabaseConfigured()) return ZERO;
  const s = since?.toISOString();
  // Minutes: add up every finished call, a page at a time.
  let seconds = 0, calls = 0;
  for (let from = 0; from < 50_000; from += 1000) {
    let q = db().from("dr_pove_calls").select("started_at, ended_at, charged_seconds, minutes").eq("status", "ended").order("created_at").range(from, from + 999);
    if (s) q = q.gte("created_at", s);
    const { data, error } = await q;
    if (error || !data?.length) break;
    for (const c of data) { seconds += callSeconds(c); calls += 1; }
    if (data.length < 1000) break;
  }
  const head = (t: string) => { const q = db().from(t).select("id", { count: "exact", head: true }); return s ? q.gte("created_at", s) : q; };
  const [checklists, tests, medPlans] = await Promise.all([
    n(head("dr_pove_calls").eq("status", "ended").not("summary", "is", null)),
    n(head("pove_tasks").eq("source", "test").is("ref", null)),
    n(head("pove_med_plans")),
  ]);
  return { calls, minutes: Math.round(seconds / 60), checklists, tests, medPlans };
}

let cached: { at: number; value: Impact } | null = null;
/** All-time totals, worked out at most every 10 minutes (the landing page is busy). */
export async function impactCached(): Promise<Impact> {
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.value;
  const value = await impact().catch(() => ZERO);
  cached = { at: Date.now(), value };
  return value;
}

/** Round down to a friendly number: 1,234 → 1,200; 87 → 80; 12,345 → 12,000. Exported for tests. */
export function roundDown(n: number): number {
  if (n < 100) return Math.floor(n / 10) * 10;
  if (n < 1000) return Math.floor(n / 50) * 50;
  if (n < 10_000) return Math.floor(n / 100) * 100;
  return Math.floor(n / 1000) * 1000;
}

export interface ProofStat { value: number; label: string }
/** What the landing page shows: each number rounded down, and only once it's big enough to mean something. */
export function proofStats(i: Impact, min = 50): ProofStat[] {
  const all: ProofStat[] = [
    { value: i.minutes, label: "minutes of calls" },
    { value: i.checklists, label: "care checklists sent" },
    { value: i.tests, label: "tests recommended" },
    { value: i.medPlans, label: "medicine plans sent" },
  ];
  const shown = all.filter((x) => x.value >= min).map((x) => ({ ...x, value: roundDown(x.value) }));
  return shown.length >= 2 ? shown : [];
}
