import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isSource, type Payment, type PoveData } from "./revenue";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Supabase returns up to 1,000 rows at a time, so read page by page. */
async function all(build: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: { message: string } | null }>) {
  const rows: any[] = [];
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) return { rows, error };
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return { rows, error: null };
}

/**
 * Every payment ever received, newest first: Dr. Pove minutes, paid health checks and plans, paid
 * consults (even ones cancelled later, since the money came in), and WhatsApp payments the team
 * entered. Each payment is read from the one table it lives in, so nothing is counted twice; free
 * minutes the team gives (₦0) are usage, not revenue, and are left out here.
 * needsSql is true until SQL 18 is run (refunds and WhatsApp payments need it).
 */
export async function loadPayments(): Promise<{ payments: Payment[]; needsSql: boolean }> {
  const sb = supabaseAdmin();
  let needsSql = false;

  const purchases = async (refunds: boolean) => all((a, b) => sb.from("plan_purchases")
    .select(`id, kind, user_id, email, reference, amount_kobo, paid_at, created_at${refunds ? ", refunded_at, refund_note" : ""}`)
    .eq("status", "paid").order("id").range(a, b));
  const bookings = async (refunds: boolean) => all((a, b) => sb.from("bookings")
    .select(`id, user_id, name, phone, email, amount_kobo, paid_at, status, paystack_reference, consult_type_name${refunds ? ", refunded_at, refund_note" : ""}`)
    .not("paid_at", "is", null).order("id").range(a, b));

  let [pp, bk] = await Promise.all([purchases(true), bookings(true)]);
  if (pp.error || bk.error) {
    needsSql = true;
    [pp, bk] = await Promise.all([purchases(false), bookings(false)]);
  }
  const off = await all((a, b) => sb.from("offline_payments").select("*").order("id").range(a, b));
  if (off.error) needsSql = true;
  // Dr. Pove: minutes bought (after SQL 38), and the older calls that were paid one at a time.
  const topups = (withEmail: boolean) => all((a, b) => sb.from("pove_topups").select(`id, user_id, reference, seconds, amount_kobo, paid_at, created_at${withEmail ? ", email" : ""}`).eq("status", "paid").gt("amount_kobo", 0).order("id").range(a, b));
  const [firstTops, calls] = await Promise.all([
    topups(true), // the receipt email (guests without an account), after SQL 40
    all((a, b) => sb.from("dr_pove_calls").select("id, user_id, reference, minutes, amount_kobo, paid_at").not("paid_at", "is", null).gt("amount_kobo", 0).order("id").range(a, b)),
  ]);
  const tops = firstTops.error ? await topups(false) : firstTops;

  // Names and member IDs for people with an account.
  const ids = [...new Set([...pp.rows, ...bk.rows, ...off.rows, ...tops.rows, ...calls.rows].map((r) => r.user_id).filter(Boolean))] as string[];
  const people = new Map<string, { email: string | null; full_name: string | null; phone: string | null; member_code: string | null }>();
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const res = await sb.from("profiles").select("id, email, full_name, phone, member_code").in("id", chunk);
    const data: any[] = res.error ? ((await sb.from("profiles").select("id, email, full_name, phone").in("id", chunk)).data ?? []) : (res.data ?? []);
    for (const p of data) people.set(p.id, { email: p.email, full_name: p.full_name, phone: p.phone, member_code: p.member_code ?? null });
  }
  const who = (r: any) => people.get(r.user_id);

  const payments: Payment[] = [
    ...pp.rows.map((r): Payment => ({
      id: r.id, table: "plan_purchases", source: r.kind === "check" ? "check" : "plan", amountKobo: r.amount_kobo,
      paidAt: r.paid_at ?? r.created_at, name: who(r)?.full_name ?? null, email: r.email ?? who(r)?.email ?? null, phone: who(r)?.phone ?? null,
      memberCode: who(r)?.member_code ?? null, reference: r.reference, via: "paystack", description: r.kind === "check" ? "Health check (online)" : r.kind === "family" ? "Family member, 1 month (online)" : "Poveon plan (online)",
      refundedAt: r.refunded_at ?? null, refundNote: r.refund_note ?? null, enteredBy: null, status: null,
    })),
    ...bk.rows.map((r): Payment => ({
      id: r.id, table: "bookings", source: "consult", amountKobo: r.amount_kobo, paidAt: r.paid_at,
      name: r.name ?? who(r)?.full_name ?? null, email: r.email ?? who(r)?.email ?? null, phone: r.phone ?? who(r)?.phone ?? null,
      memberCode: who(r)?.member_code ?? null, reference: r.paystack_reference, via: "paystack", description: r.consult_type_name ?? "Doctor consult",
      refundedAt: r.refunded_at ?? null, refundNote: r.refund_note ?? null, enteredBy: null, status: r.status,
    })),
    ...off.rows.map((r): Payment => ({
      id: r.id, table: "offline_payments", source: isSource(r.kind) ? r.kind : "other", amountKobo: r.amount_kobo, paidAt: r.paid_at,
      name: r.name ?? who(r)?.full_name ?? null, email: r.email ?? who(r)?.email ?? null, phone: r.phone ?? who(r)?.phone ?? null,
      memberCode: r.member_code ?? who(r)?.member_code ?? null, reference: r.reference, via: r.paid_via, description: r.description,
      refundedAt: r.refunded_at ?? null, refundNote: r.refund_note ?? null, enteredBy: r.entered_by, status: null,
    })),
    ...tops.rows.map((r): Payment => ({
      id: r.id, table: "pove_topups", source: "dr_pove", amountKobo: r.amount_kobo, paidAt: r.paid_at ?? r.created_at,
      name: who(r)?.full_name ?? (who(r) ? null : "Guest (no account yet)"), email: who(r)?.email ?? r.email ?? null, phone: who(r)?.phone ?? null, memberCode: who(r)?.member_code ?? null,
      reference: r.reference, via: "paystack", description: `${Math.round(r.seconds / 60)} minutes of Dr. Pove`, minutes: Math.round(r.seconds / 60),
      refundedAt: null, refundNote: null, enteredBy: null, status: null,
    })),
    ...calls.rows.map((r): Payment => ({
      id: r.id, table: "dr_pove_calls", source: "dr_pove", amountKobo: r.amount_kobo, paidAt: r.paid_at,
      name: who(r)?.full_name ?? null, email: who(r)?.email ?? null, phone: who(r)?.phone ?? null, memberCode: who(r)?.member_code ?? null,
      reference: r.reference, via: "paystack", description: `Dr. Pove call, ${r.minutes} minutes (paid per call)`, minutes: r.minutes,
      refundedAt: null, refundNote: null, enteredBy: null, status: null,
    })),
  ].filter((p) => p.paidAt && p.amountKobo > 0);

  payments.sort((x, y) => y.paidAt.localeCompare(x.paidAt));
  return { payments, needsSql };
}

/**
 * Dr. Pove's minutes, for the usage part of Revenue: every call (how long it counted), minutes the
 * team gave, starter minutes new patients got, and the minutes people still hold. Before SQL 38/39
 * the parts that need them are simply empty.
 */
export async function loadPoveUsage(starterMinutes: number): Promise<PoveData> {
  const sb = supabaseAdmin();
  const withCredit = await all((a, b) => sb.from("dr_pove_calls").select("started_at, ended_at, minutes, credit, charged_seconds").not("started_at", "is", null).order("id").range(a, b));
  const calls = withCredit.error
    ? await all((a, b) => sb.from("dr_pove_calls").select("started_at, ended_at, minutes").not("started_at", "is", null).order("id").range(a, b))
    : withCredit;
  const [gifts, credits] = await Promise.all([
    all((a, b) => sb.from("pove_topups").select("seconds, paid_at, created_at").eq("status", "paid").eq("amount_kobo", 0).order("id").range(a, b)),
    all((a, b) => sb.from("pove_credits").select("seconds, trial_at").order("user_id").range(a, b)),
  ]);
  const trialsOk = !credits.error;
  const held = trialsOk ? credits : await all((a, b) => sb.from("pove_credits").select("seconds").order("user_id").range(a, b));
  return {
    calls: calls.rows.map((r) => ({ startedAt: r.started_at, endedAt: r.ended_at ?? null, minutes: r.minutes ?? 0, credit: !!r.credit, chargedSeconds: r.charged_seconds ?? 0 })),
    gifts: gifts.rows.map((r) => ({ at: r.paid_at ?? r.created_at, seconds: r.seconds })),
    // Starter minutes aren't stored per person, so each counts at today's setting.
    trials: trialsOk ? credits.rows.filter((r) => r.trial_at).map((r) => ({ at: r.trial_at, seconds: starterMinutes * 60 })) : [],
    heldSeconds: held.rows.reduce((n, r) => n + (r.seconds ?? 0), 0),
    ready: !held.error,
  };
}
