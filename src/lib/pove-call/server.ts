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
import { APP_LINKS, asSummary, CALL_MINUTES, cleanUtterance, clockStart, expired, MAX_TURNS, POVE_GREETING, resumeLeft, secondsLeft, usedSeconds, welcomeBackLine, type SeeDoctor, type Summary, type Turn } from "./util";

const db = () => supabaseAdmin();
/** Tools a plan item can open (filling the tool in ticks the item off). */
const PLAN_TOOLS = ["none", ...READY_TOOLS.map((t) => t.slug).filter((x) => x !== "family-watch" && x !== "genotype" && x !== "lab-explainer")] as [string, ...string[]];
const ID_OK = /^[0-9a-f-]{36}$/i;
const MODEL = "claude-opus-5-5";

export interface Call { id: string; user_id: string; reference: string | null; amount_kobo: number; status: "pending" | "paid" | "active" | "ended" | "failed"; minutes: number; transcript: Turn[]; summary: Summary | null; urgent: boolean; see_doctor: SeeDoctor | null; created_at: string; paid_at: string | null; started_at: string | null; ended_at: string | null }
const COLS = "id, user_id, reference, amount_kobo, status, minutes, transcript, summary, urgent, see_doctor, created_at, paid_at, started_at, ended_at";

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const voiceConfigured = () => Boolean(process.env.ELEVENLABS_API_KEY);

/* ---------------------------------------------------------------- Settings */

export async function callSettings(): Promise<{ price: number; minutes: number }> {
  const { data, error } = await db().from("booking_settings").select("pove_call_price, pove_call_minutes").eq("id", 1).maybeSingle();
  const price = data?.pove_call_price ?? 2000; // Dr Pove is paid, even while the rest is free
  // Every call is at least a full 15 minutes.
  if (error || !data) return { price, minutes: CALL_MINUTES };
  return { price, minutes: Math.max(CALL_MINUTES, data.pove_call_minutes ?? CALL_MINUTES) };
}
export async function saveCallSettings(price: number, minutes: number) {
  const p = Math.min(100_000, Math.max(0, Math.round(price) || 0));
  const m = Math.min(60, Math.max(CALL_MINUTES, Math.round(minutes) || CALL_MINUTES));
  const { error } = await db().from("booking_settings").update({ pove_call_price: p, pove_call_minutes: m }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 34 been run?");
}

/* ---------------------------------------------------------------- Calls and payment */

export async function callOf(userId: string, id: string): Promise<Call | null> {
  if (!ID_OK.test(id)) return null;
  const { data } = await db().from("dr_pove_calls").select(COLS).eq("id", id).eq("user_id", userId).maybeSingle();
  return (data as Call) ?? null;
}
export async function callsOf(userId: string): Promise<Call[]> {
  const { data } = await db().from("dr_pove_calls").select(COLS).eq("user_id", userId).neq("status", "pending").order("created_at", { ascending: false }).limit(20);
  return (data ?? []) as Call[];
}

const opening = (): Turn[] => [{ role: "assistant", text: POVE_GREETING, at: new Date().toISOString() }];

/** Start a call. Free calls (price 0) open straight away; otherwise the patient is sent to Paystack. */
export async function startCall(user: { id: string; email: string }): Promise<{ id: string; url?: string }> {
  if (!aiConfigured()) throw new Error("Dr Pove isn't switched on yet.");
  const { price, minutes } = await callSettings();
  const reference = `PC-${randomToken(9)}`;
  const free = price === 0;
  if (!free && !paystackConfigured()) throw new Error("Payments for Dr Pove aren't switched on yet. Please try again later.");
  const { data, error } = await db().from("dr_pove_calls").insert({
    user_id: user.id, reference, amount_kobo: price * 100, minutes, status: free ? "paid" : "pending", paid_at: free ? new Date().toISOString() : null, transcript: opening(),
  }).select("id").single();
  if (error || !data) throw new Error("Couldn't start the call. Has SQL 34 been run?");
  // Dr Pove reads up on the patient while the call connects (the first time, or when something changed).
  after(() => updateMemory(user.id).then(() => undefined, () => undefined));
  if (free) return { id: data.id };
  const tx = await initializeTransaction({
    email: user.email, amountKobo: price * 100, reference, callbackUrl: `${site.siteUrl}/account/dr-pove/${data.id}?paid=${reference}`,
    metadata: { purpose: "dr_pove", call_id: data.id, custom_fields: [{ display_name: "Product", variable_name: "product", value: "A call with Dr Pove" }] },
  });
  return { id: data.id, url: tx.authorization_url };
}

/** The newest call that stopped early and can be picked up again, free, with the time it has left. */
export async function resumableCall(userId: string): Promise<{ id: string; left: number; headline: string | null } | null> {
  const calls = await callsOf(userId).catch(() => [] as Call[]);
  const c = calls[0];
  const left = c ? resumeLeft(c) : null;
  return c && left !== null ? { id: c.id, left, headline: c.summary?.headline ?? null } : null;
}

/**
 * Carry on a call that stopped early, at no charge. The clock is moved on so only the time already
 * used counts, and Dr Pove says welcome back. The same call goes on, so it keeps one summary.
 */
export async function resumeCall(userId: string, id: string): Promise<boolean> {
  const c = await callOf(userId, id);
  if (!c) return false;
  const left = resumeLeft(c);
  if (left === null) return false;
  if (c.status === "paid") return true; // paid for, not started yet: just open it
  const now = Date.now();
  const transcript: Turn[] = [...c.transcript, { role: "assistant", text: welcomeBackLine(left), at: new Date(now).toISOString() }];
  const { data, error } = await db().from("dr_pove_calls")
    .update({ status: "active", started_at: new Date(now - usedSeconds(c, now) * 1000).toISOString(), ended_at: null, transcript })
    .eq("id", c.id).eq("user_id", userId).eq("status", c.status).select("id");
  return !error && (data?.length ?? 0) > 0;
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
  // Just picked up again: the clock starts again from now, not from when "Continue" was tapped.
  const startedAtRaw = clockStart(call.started_at, call.transcript);
  if (expired(startedAtRaw, call.minutes)) throw new Error("This call's time is up.");
  const text = cleanUtterance(textRaw);
  if (!text) throw new Error("I didn't catch that. Please try again.");
  if (call.transcript.length >= MAX_TURNS) throw new Error("This call has reached its limit.");
  return { call, text, startedAt: startedAtRaw ?? new Date().toISOString() };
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
  // A call picked up again keeps its earlier summary if a new one can't be written.
  if (!summary && call.summary) summary = asSummary(call.summary);
  if (summary) seeDoctor = call.urgent ? "emergency" : summary.see_doctor;
  else if (call.urgent) seeDoctor = "emergency";
  if (summary && call.urgent) summary = { ...summary, see_doctor: "emergency" };
  const ended = new Date().toISOString();
  // Do what the patient asked for: checklist items, tests, corrected answers.
  if (summary) {
    const doneAfter = await applyCallActions(call.user_id, call.id, summary, seeDoctor, ended);
    summary = { ...summary, done_after: [...new Set([...(asSummary(call.summary)?.done_after ?? []), ...doneAfter])] };
  }
  await db().from("dr_pove_calls").update({ status: "ended", ended_at: ended, summary, see_doctor: seeDoctor }).eq("id", call.id);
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
  const { data } = await db().from("dr_pove_calls").select(COLS).neq("status", "pending").order("created_at", { ascending: false }).limit(limit);
  const rows = (data ?? []) as Call[];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: profs } = ids.length ? await db().from("profiles").select("id, email").in("id", ids) : { data: [] };
  return rows.map((r) => ({ ...r, email: (profs ?? []).find((p) => p.id === r.user_id)?.email ?? "" }));
}
