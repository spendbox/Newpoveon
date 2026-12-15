import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { after } from "next/server";
import { z } from "zod";
import { site } from "@/config/site";
import { looksUrgent } from "@/lib/doctors/util";
import { initializeTransaction, paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { READY_TOOLS } from "@/lib/tools/registry";
import { patientContext } from "./brief";
import { applyCallActions, summaryExtras } from "./agent";
import { clearMemory, updateMemory } from "./memory";
import { SUMMARY_PROMPT, SYSTEM_PROMPT, turnNote } from "./prompt";
import { APP_LINKS, asSummary, CALL_MINUTES, cleanUtterance, DEFAULT_FREE_MINUTES, DEFAULT_MINUTE_PRICE, expired, MAX_TURNS, POVE_GREETING, secondsLeft, topupMinutes, usedSeconds, type SeeDoctor, type Summary, type Turn } from "./util";

const db = () => supabaseAdmin();
/** Tools a plan item can open (filling the tool in ticks the item off). */
const PLAN_TOOLS = ["none", ...READY_TOOLS.map((t) => t.slug).filter((x) => x !== "family-watch" && x !== "genotype" && x !== "lab-explainer")] as [string, ...string[]];
const ID_OK = /^[0-9a-f-]{36}$/i;
const MODEL = "claude-opus-5-5";

export interface Call { id: string; user_id: string; reference: string | null; amount_kobo: number; status: "pending" | "paid" | "active" | "ended" | "failed"; minutes: number; transcript: Turn[]; summary: Summary | null; urgent: boolean; see_doctor: SeeDoctor | null; created_at: string; paid_at: string | null; started_at: string | null; ended_at: string | null; credit?: boolean; charged_seconds?: number }
const BASE_COLS = "id, user_id, reference, amount_kobo, status, minutes, transcript, summary, urgent, see_doctor, created_at, paid_at, started_at, ended_at";
/** Call time needs SQL 38. Until it's run, calls are read without it (checked again every few minutes). */
let creditCheck: { at: number; ok: Promise<boolean> } | null = null;
export function creditReady(): Promise<boolean> {
  if (!creditCheck || Date.now() - creditCheck.at > 300_000) {
    const ok = Promise.resolve(db().from("dr_pove_calls").select("credit").limit(1)).then((r) => !r.error, () => false);
    creditCheck = { at: Date.now(), ok };
    return ok;
  }
  return creditCheck.ok;
}
const cols = async () => ((await creditReady()) ? `${BASE_COLS}, credit, charged_seconds` : BASE_COLS);

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const voiceConfigured = () => Boolean(process.env.ELEVENLABS_API_KEY);

/* ---------------------------------------------------------------- Settings */

export interface CallSettings {
  /** Naira per minute of call time. 0 makes calls free, at `minutes` each. */
  price: number;
  minutes: number;
  /** Minutes each new person gets free, once. */
  freeMinutes: number;
}

export async function callSettings(): Promise<CallSettings> {
  // No database (or before SQL 39): use the defaults, never break a page.
  const { data, error } = await Promise.resolve().then(() => db().from("booking_settings").select("pove_minute_price, pove_free_minutes").eq("id", 1).maybeSingle())
    .catch(() => ({ data: null, error: true }));
  if (error || !data) return { price: DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES, freeMinutes: 0 }; // before SQL 39
  return { price: data.pove_minute_price ?? DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES, freeMinutes: data.pove_free_minutes ?? DEFAULT_FREE_MINUTES };
}
export async function saveCallSettings(price: number, freeMinutes: number) {
  const p = Math.min(10_000, Math.max(0, Math.round(price) || 0));
  const f = Math.min(60, Math.max(0, Math.round(freeMinutes) || 0));
  const { error } = await db().from("booking_settings").update({ pove_minute_price: p, pove_free_minutes: f }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 39 been run?");
}

/* ---------------------------------------------------------------- Calls and payment */

export async function callOf(userId: string, id: string): Promise<Call | null> {
  if (!ID_OK.test(id)) return null;
  const { data } = await db().from("dr_pove_calls").select(await cols()).eq("id", id).eq("user_id", userId).maybeSingle();
  return (data as unknown as Call) ?? null;
}
export async function callsOf(userId: string): Promise<Call[]> {
  const { data } = await db().from("dr_pove_calls").select(await cols()).eq("user_id", userId).neq("status", "pending").order("created_at", { ascending: false }).limit(20);
  return (data ?? []) as unknown as Call[];
}

const opening = (): Turn[] => [{ role: "assistant", text: POVE_GREETING, at: new Date().toISOString() }];

/* ---------------------------------------------------------------- Call time */

/** Seconds of call time someone has left. */
export async function creditOf(userId: string): Promise<number> {
  if (!(await creditReady())) return 0;
  const { data } = await db().from("pove_credits").select("seconds").eq("user_id", userId).maybeSingle();
  return (data as { seconds: number } | null)?.seconds ?? 0;
}

/** Buy call time: any whole number of minutes from 5 to 60, at the admin's price per minute. Returns the Paystack page. */
export async function startTopup(user: { id: string; email: string }, minutesRaw: unknown): Promise<string> {
  const minutes = topupMinutes(minutesRaw);
  if (!minutes) throw new Error("Please pick between 5 and 60 minutes.");
  const { price } = await callSettings();
  if (price === 0) throw new Error("Calls are free right now: no need to add minutes.");
  if (!paystackConfigured()) throw new Error("Payments for Dr Pove aren't switched on yet. Please try again later.");
  if (!(await creditReady())) throw new Error("Adding minutes isn't ready yet. Please try again later.");
  const reference = `PT-${randomToken(9)}`;
  const amountKobo = price * minutes * 100;
  const { error } = await db().from("pove_topups").insert({ user_id: user.id, reference, seconds: minutes * 60, amount_kobo: amountKobo });
  if (error) throw new Error("Couldn't start the payment. Please try again.");
  const tx = await initializeTransaction({
    email: user.email, amountKobo, reference, callbackUrl: `${site.siteUrl}/account/dr-pove?topup=${reference}`,
    metadata: { purpose: "dr_pove_time", custom_fields: [{ display_name: "Product", variable_name: "product", value: `${minutes} minutes with Dr Pove` }] },
  });
  return tx.authorization_url;
}

/**
 * New people get their first minutes free, once: the first time they open Dr Pove. Someone who has
 * had call time before (a row already there) doesn't get them again. Returns the minutes given.
 */
export async function giveStarterMinutes(userId: string): Promise<number> {
  const { price, freeMinutes } = await callSettings();
  if (!price || !freeMinutes || !(await creditReady())) return 0;
  const { data, error } = await db().from("pove_credits")
    .upsert({ user_id: userId, seconds: freeMinutes * 60, trial_at: new Date().toISOString() }, { onConflict: "user_id", ignoreDuplicates: true })
    .select("user_id");
  return !error && data?.length ? freeMinutes : 0;
}

/** The admin gives someone free minutes (by their email). Kept with the top-ups, at ₦0. */
export async function giftMinutes(email: string, minutes: number): Promise<{ email: string; minutes: number }> {
  const m = Math.round(minutes);
  if (!Number.isFinite(m) || m < 1 || m > 600) throw new Error("Give between 1 and 600 minutes.");
  const e = email.trim().toLowerCase();
  const { data: p } = await db().from("profiles").select("id, email").ilike("email", e).maybeSingle();
  if (!p) throw new Error("No one with that email has an account.");
  const { error } = await db().rpc("pove_credit_add", { p_user: p.id, p_delta: m * 60 });
  if (error) throw new Error("Couldn't add the minutes. Has SQL 38 been run?");
  await db().from("pove_topups").insert({ user_id: p.id, reference: `GIFT-${randomToken(9)}`, seconds: m * 60, amount_kobo: 0, status: "paid", paid_at: new Date().toISOString() });
  return { email: p.email ?? e, minutes: m };
}

export const isTopupReference = (r: unknown): r is string => typeof r === "string" && /^PT-[A-Za-z0-9_-]{6,40}$/.test(r);

/** Add the time once Paystack says it's paid. Safe to run twice (webhook and return page). */
export async function confirmTopup(reference: string): Promise<{ status: "paid" | "pending"; seconds: number }> {
  if (!isTopupReference(reference)) return { status: "pending", seconds: 0 };
  const { data: t } = await db().from("pove_topups").select("id, user_id, seconds, amount_kobo, status").eq("reference", reference).maybeSingle();
  if (!t) return { status: "pending", seconds: 0 };
  if (t.status === "paid") return { status: "paid", seconds: t.seconds };
  const tx = await verifyTransaction(reference);
  if (tx.status !== "success" || tx.amount !== t.amount_kobo) return { status: "pending", seconds: 0 };
  // Only the first to flip it to paid adds the time.
  const { data: won } = await db().from("pove_topups").update({ status: "paid", paid_at: tx.paid_at ?? new Date().toISOString() }).eq("id", t.id).eq("status", "pending").select("id");
  if (won?.length) {
    const { error } = await db().rpc("pove_credit_add", { p_user: t.user_id, p_delta: t.seconds });
    if (error) {
      await db().from("pove_topups").update({ status: "pending", paid_at: null }).eq("id", t.id); // try again next time
      throw new Error(error.message);
    }
  }
  return { status: "paid", seconds: t.seconds };
}

/** Take the time a call has used so far off the person's call time. */
const lastSaid = (t: Turn[]) => Math.max(0, ...(t ?? []).map((x) => Date.parse(x.at) || 0));

async function chargeCall(call: Call, used: number) {
  if (!call.credit) return;
  const { error } = await db().rpc("pove_charge", { p_call: call.id, p_used: Math.max(0, Math.round(used)) });
  if (error) console.error("[pove charge]", error.message);
}

/**
 * Start a call. Free calls (price 0) are 15 minutes. Otherwise the call uses the person's minutes,
 * for as long as they have: what they don't use stays for next time.
 */
export async function startCall(user: { id: string; email: string }): Promise<{ id: string; url?: string; needTime?: boolean }> {
  if (!aiConfigured()) throw new Error("Dr Pove isn't switched on yet.");
  const { price, minutes } = await callSettings();
  const free = price === 0;
  let row: Record<string, unknown>;
  if (free) row = { minutes, amount_kobo: 0 };
  else {
    if (!(await creditReady())) throw new Error("Calls with Dr Pove aren't ready yet. Please try again later.");
    // A call already going (another tab, or tapped twice): go back to it, so the same minutes
    // can't be used by two calls at once. A started call is "live" until 3 minutes after the last words.
    const { data: open } = await db().from("dr_pove_calls").select("id, status, transcript").eq("user_id", user.id).eq("credit", true)
      .in("status", ["paid", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const left = await creditOf(user.id);
    if (open?.status === "active" && Date.now() - lastSaid(open.transcript as Turn[]) < 3 * 60_000) return { id: open.id };
    if (left < 60) return { id: "", needTime: true };
    if (open?.status === "paid") {
      await db().from("dr_pove_calls").update({ minutes: Math.floor(left / 60), transcript: opening() }).eq("id", open.id);
      return { id: open.id };
    }
    row = { minutes: Math.max(1, Math.floor(left / 60)), amount_kobo: 0, credit: true };
  }
  const { data, error } = await db().from("dr_pove_calls").insert({
    ...row, user_id: user.id, reference: `PC-${randomToken(9)}`, status: "paid", paid_at: new Date().toISOString(), transcript: opening(),
  }).select("id").single();
  if (error || !data) throw new Error("Couldn't start the call. Please try again.");
  // Dr Pove reads up on the patient while the call connects (the first time, or when something changed).
  after(() => updateMemory(user.id).then(() => undefined, () => undefined));
  return { id: data.id };
}

export const isCallReference = (r: unknown): r is string => typeof r === "string" && /^PC-[A-Za-z0-9_-]{6,40}$/.test(r);

export async function confirmCallPayment(reference: string, _source: "webhook" | "verify"): Promise<"paid" | "pending"> {
  void _source;
  if (!isCallReference(reference)) return "pending";
  const { data: c } = await db().from("dr_pove_calls").select("id, amount_kobo, status").eq("reference", reference).maybeSingle();
  if (!c) return "pending";
  if (c.status !== "pending") return "paid";
  const tx = await verifyTransaction(reference);
  if (tx.status !== "success" || tx.amount !== c.amount_kobo) return "pending";
  await db().from("dr_pove_calls").update({ status: "paid", paid_at: tx.paid_at ?? new Date().toISOString() }).eq("id", c.id).eq("status", "pending");
  return "paid";
}

/* ---------------------------------------------------------------- The conversation */

const SummarySchema = z.object({
  headline: z.string(), told_me: z.array(z.string()), may_be: z.array(z.string()), can_do: z.array(z.string()), warning_signs: z.array(z.string()), tests: z.array(z.string()),
  see_doctor: z.enum(["emergency", "soon", "routine", "not_needed"]), see_doctor_reason: z.string(), questions_for_doctor: z.array(z.string()),
  plan: z.array(z.object({ task: z.string(), why: z.string(), how: z.string(), when: z.enum(["today", "daily", "this_week"]), person: z.string(), tool: z.enum(PLAN_TOOLS) })), plan_days: z.number().int(),
  requests: z.array(z.object({ title: z.string(), link: z.enum(APP_LINKS) })),
  suggested_tests: z.array(z.object({ name: z.string(), why: z.string() })),
  answer_updates: z.array(z.object({ question_id: z.string(), answer: z.string() })),
});

/** The call opens with Dr Pove's greeting, so a short "connected" line comes first (the API wants a person to speak first). */
const asMessages = (t: Turn[]) => [{ role: "user" as const, content: "(The call has connected.)" }, ...t.map((x) => ({ role: x.role, content: x.text }))];

/** Checks before Dr Pove answers. Throws a message the patient can read if the call can't go on. */
export function prepareTurn(call: Call, textRaw: string) {
  if (!aiConfigured()) throw new Error("Dr Pove isn't switched on yet.");
  if (call.status !== "paid" && call.status !== "active") throw new Error("This call has ended.");
  if (expired(call.started_at, call.minutes)) throw new Error("This call's time is up.");
  const text = cleanUtterance(textRaw);
  if (!text) throw new Error("I didn't catch that. Please try again.");
  if (call.transcript.length >= MAX_TURNS) throw new Error("This call has reached its limit.");
  return { call, text, startedAt: call.started_at ?? new Date().toISOString() };
}

export type TurnEvent = { t: string } | { done: true; emergency: boolean; end: boolean; secondsLeft: number };

/** Take the [EMERGENCY] / [END] tags off the reply, and hold back a tag that is still arriving. Exported for tests. */
export function splitTags(full: string) {
  const emergency = /\[EMERGENCY\]/.test(full), end = /\[END\]/.test(full);
  let shown = full.replace(/\[(EMERGENCY|END)\]/g, "");
  const partial = shown.match(/\[[A-Z]{0,9}$/);
  if (partial) shown = shown.slice(0, partial.index);
  return { shown, emergency, end };
}

/**
 * One back-and-forth, streamed: Dr Pove's words arrive as he thinks of them, so the phone can start
 * speaking the first sentence straight away. Fast mode first; if that stalls before any words, a
 * normal-speed try. The patient always gets an answer, and never a guess.
 */
export async function* streamTurn(prep: ReturnType<typeof prepareTurn>): AsyncGenerator<TurnEvent> {
  const { call, text, startedAt } = prep;
  const urgentHint = looksUrgent(text);
  const left = secondsLeft(startedAt, call.minutes);
  const transcript: Turn[] = [...call.transcript, { role: "user", text, at: new Date().toISOString() }];
  const context = await patientContext(call.user_id, call.id).catch(() => "");
  const note = turnNote({ minutesLeft: Math.max(1, Math.ceil(left / 60)), urgentHint });

  let full = "", sent = 0;
  for (const fast of [true, false]) {
    if (sent) break;
    const ac = new AbortController();
    let timer = setTimeout(() => ac.abort(), fast ? 12_000 : 20_000); // until the first words
    try {
      const stream = new Anthropic({ maxRetries: 0 }).beta.messages.stream({
        model: MODEL, max_tokens: 500,
        ...(fast ? { speed: "fast" as const } : {}),
        cache_control: { type: "ephemeral" },
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: [{ type: "text", text: SYSTEM_PROMPT }, ...(context ? [{ type: "text" as const, text: context, cache_control: { type: "ephemeral" as const } }] : [])],
        messages: [...asMessages(transcript), { role: "system" as const, content: note }],
      }, { signal: ac.signal });
      for await (const ev of stream) {
        if (ev.type !== "content_block_delta" || ev.delta.type !== "text_delta") continue;
        full += ev.delta.text;
        const { shown } = splitTags(full);
        if (shown.length > sent) {
          if (!sent) { clearTimeout(timer); timer = setTimeout(() => ac.abort(), 30_000); }
          yield { t: shown.slice(sent) };
          sent = shown.length;
        }
      }
      const msg = await stream.finalMessage();
      clearTimeout(timer);
      if (msg.stop_reason === "refusal" && !sent) full = "";
      break;
    } catch (e) {
      clearTimeout(timer);
      console.error(`[dr-pove turn${fast ? " fast" : ""}]`, (e as Error).message);
    }
  }

  let { shown, emergency, end } = splitTags(full);
  if (!shown.trim()) {
    // Never leave the patient hanging, and never guess: a safe fallback.
    shown = urgentHint ? "What you describe could be serious. Please call 112 or go to the nearest hospital now." : "I'm sorry, I had a problem hearing that. Could you say it again?";
    emergency = urgentHint; end = urgentHint;
    yield { t: shown };
  } else if (shown.length > sent) yield { t: shown.slice(sent) };
  emergency = emergency || (urgentHint && shown.includes("112"));
  transcript.push({ role: "assistant", text: cleanUtterance(shown), at: new Date().toISOString() });
  await db().from("dr_pove_calls").update({ transcript, status: "active", started_at: startedAt, urgent: call.urgent || emergency }).eq("id", call.id);
  // Call time is taken off as the call goes, so a call left open never costs more than it used.
  await chargeCall(call, usedSeconds({ ...call, status: "active", started_at: startedAt, ended_at: null, transcript }));
  yield { done: true, emergency, end: end || emergency, secondsLeft: left };
}

/** Finish the call and write the summary the patient keeps. Safe to call twice. */
export async function endCall(call: Call): Promise<Call> {
  if (call.status === "ended") return call;
  const userTurns = call.transcript.filter((t) => t.role === "user").length;
  let summary: Summary | null = null;
  let seeDoctor: SeeDoctor | null = null;
  if (userTurns >= 2 && aiConfigured()) {
    try {
      const client = new Anthropic({ timeout: 45_000, maxRetries: 0 });
      const transcript = call.transcript.map((t) => `${t.role === "user" ? "Patient" : "Dr Pove"}: ${t.text}`).join("\n");
      const msg = await client.beta.messages.parse({
        model: MODEL, max_tokens: 2000,
        output_config: { effort: "low", format: betaZodOutputFormat(SummarySchema) },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: SUMMARY_PROMPT,
        messages: [{ role: "user", content: `${await summaryExtras(call.user_id).catch(() => "")}\n\nTHE CALL:\n${transcript}` }],
      });
      if (msg.stop_reason !== "refusal") summary = (msg.parsed_output as Summary | null) ?? null;
    } catch (e) { console.error("[dr-pove summary]", (e as Error).message); }
  }
  if (summary) seeDoctor = call.urgent ? "emergency" : summary.see_doctor;
  else if (call.urgent) seeDoctor = "emergency";
  if (summary && call.urgent) summary = { ...summary, see_doctor: "emergency" };
  const ended = new Date().toISOString();
  // Do what the patient asked for: checklist items, tests, corrected answers.
  if (summary) {
    const doneAfter = await applyCallActions(call.user_id, call.id, summary, seeDoctor, ended);
    summary = { ...summary, done_after: doneAfter };
  }
  await db().from("dr_pove_calls").update({ status: "ended", ended_at: ended, summary, see_doctor: seeDoctor }).eq("id", call.id);
  await chargeCall(call, usedSeconds({ ...call, ended_at: ended }));
  // Then Dr Pove updates his notes on the patient with what was said.
  if (userTurns >= 1) after(() => updateMemory(call.user_id, { transcript: call.transcript }).then(() => undefined, () => undefined));
  return { ...call, status: "ended", ended_at: ended, summary, see_doctor: seeDoctor };
}

export const callSummary = (c: Call) => asSummary(c.summary);

/**
 * Delete finished calls (one, or all of them): the words, the summary and the record. Items they put on
 * the checklist stay, as they're the patient's own. Dr Pove's notes are written again without them.
 */
export async function deleteCalls(userId: string, which: string[] | "all"): Promise<number> {
  // Find the calls first, so everything they left behind goes with them.
  let find = db().from("dr_pove_calls").select("id").eq("user_id", userId).in("status", ["ended", "failed", "pending"]);
  if (which !== "all") {
    const ids = which.filter((x) => ID_OK.test(x)).slice(0, 50);
    if (!ids.length) return 0;
    find = find.in("id", ids);
  }
  const { data: found, error: findErr } = await find;
  if (findErr) throw new Error("Couldn't delete. Please try again.");
  const ids = (found ?? []).map((r) => (r as { id: string }).id);
  if (!ids.length) return 0;
  // The checklist items and everyday cards each call added.
  const { error: taskErr } = await db().from("pove_tasks").delete().eq("user_id", userId).in("call_id", ids);
  if (taskErr) throw new Error("Couldn't delete. Please try again.");
  // The calls themselves: what was said and the summary.
  const { count, error } = await db().from("dr_pove_calls").delete({ count: "exact" }).eq("user_id", userId).in("id", ids);
  if (error) throw new Error("Couldn't delete. Please try again.");
  // What Dr Pove learned: wiped now, then rebuilt only from the calls that are left.
  await clearMemory(userId).catch(() => undefined);
  after(() => updateMemory(userId, { fresh: true }).then(() => undefined, () => undefined));
  return count ?? 0;
}

/* ---------------------------------------------------------------- Admin */

export async function recentCalls(limit = 50): Promise<(Call & { email: string })[]> {
  const { data } = await db().from("dr_pove_calls").select(await cols()).neq("status", "pending").order("created_at", { ascending: false }).limit(limit);
  const rows = (data ?? []) as unknown as Call[];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: profs } = ids.length ? await db().from("profiles").select("id, email").in("id", ids) : { data: [] };
  return rows.map((r) => ({ ...r, email: (profs ?? []).find((p) => p.id === r.user_id)?.email ?? "" }));
}

/** Paid top-ups of call time, newest first (after SQL 38). */
export async function recentTopups(limit = 30): Promise<{ reference: string; seconds: number; amount_kobo: number; created_at: string; paid_at: string | null; email: string }[]> {
  const { data, error } = await db().from("pove_topups").select("reference, user_id, seconds, amount_kobo, created_at, paid_at").eq("status", "paid").order("paid_at", { ascending: false }).limit(limit);
  if (error || !data) return [];
  const ids = [...new Set(data.map((r) => r.user_id))];
  const { data: profs } = ids.length ? await db().from("profiles").select("id, email").in("id", ids) : { data: [] };
  return data.map((r) => ({ ...r, email: (profs ?? []).find((p) => p.id === r.user_id)?.email ?? "" }));
}
