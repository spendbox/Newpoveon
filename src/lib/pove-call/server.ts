import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { site } from "@/config/site";
import { looksUrgent } from "@/lib/doctors/util";
import { initializeTransaction, paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { patientContext } from "./context";
import { SUMMARY_PROMPT, SYSTEM_PROMPT, turnNote } from "./prompt";
import { asSummary, cleanUtterance, expired, MAX_TURNS, PLAN_KEY, planView, POVE_GREETING, secondsLeft, type PlanView, type SeeDoctor, type Summary, type Turn } from "./util";

const db = () => supabaseAdmin();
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
  if (error || !data) return { price, minutes: 15 };
  return { price, minutes: data.pove_call_minutes ?? 15 };
}
export async function saveCallSettings(price: number, minutes: number) {
  const p = Math.min(100_000, Math.max(0, Math.round(price) || 0));
  const m = Math.min(60, Math.max(5, Math.round(minutes) || 15));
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
  if (free) return { id: data.id };
  const tx = await initializeTransaction({
    email: user.email, amountKobo: price * 100, reference, callbackUrl: `${site.siteUrl}/account/dr-pove/${data.id}?paid=${reference}`,
    metadata: { purpose: "dr_pove", call_id: data.id, custom_fields: [{ display_name: "Product", variable_name: "product", value: "A call with Dr Pove" }] },
  });
  return { id: data.id, url: tx.authorization_url };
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
  plan: z.array(z.object({ task: z.string(), when: z.enum(["today", "daily", "this_week"]) })), plan_days: z.number().int(),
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
        messages: [{ role: "user", content: transcript }],
      });
      if (msg.stop_reason !== "refusal") summary = (msg.parsed_output as Summary | null) ?? null;
    } catch (e) { console.error("[dr-pove summary]", (e as Error).message); }
  }
  if (summary) seeDoctor = call.urgent ? "emergency" : summary.see_doctor;
  else if (call.urgent) seeDoctor = "emergency";
  if (summary && call.urgent) summary = { ...summary, see_doctor: "emergency" };
  const ended = new Date().toISOString();
  await db().from("dr_pove_calls").update({ status: "ended", ended_at: ended, summary, see_doctor: seeDoctor }).eq("id", call.id);
  return { ...call, status: "ended", ended_at: ended, summary, see_doctor: seeDoctor };
}

export const callSummary = (c: Call) => asSummary(c.summary);

/** The newest call whose plan is still running, for the Home checklist. */
export async function currentPlan(userId: string): Promise<{ call: Call; view: PlanView } | null> {
  const { data } = await db().from("dr_pove_calls").select(COLS).eq("user_id", userId).eq("status", "ended").not("summary", "is", null).order("ended_at", { ascending: false }).limit(3);
  for (const call of (data ?? []) as Call[]) {
    const s = asSummary(call.summary);
    const view = s && call.ended_at ? planView(s, call.see_doctor, call.ended_at) : null;
    if (view) return { call, view };
  }
  return null;
}

/** Tick or untick one item of a call's plan. Only the patient's own calls. */
export async function tickPlan(userId: string, id: string, key: string, on: boolean): Promise<boolean> {
  if (!PLAN_KEY.test(key)) return false;
  const call = await callOf(userId, id);
  const s = call ? asSummary(call.summary) : null;
  if (!call || !s) return false;
  const done = new Set(Array.isArray(s.plan_done) ? s.plan_done : []);
  if (on) done.add(key); else done.delete(key);
  const plan_done = [...done].slice(-300);
  const { error } = await db().from("dr_pove_calls").update({ summary: { ...s, plan_done } }).eq("id", id).eq("user_id", userId);
  return !error;
}

/* ---------------------------------------------------------------- Admin */

export async function recentCalls(limit = 50): Promise<(Call & { email: string })[]> {
  const { data } = await db().from("dr_pove_calls").select(COLS).neq("status", "pending").order("created_at", { ascending: false }).limit(limit);
  const rows = (data ?? []) as Call[];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: profs } = ids.length ? await db().from("profiles").select("id, email").in("id", ids) : { data: [] };
  return rows.map((r) => ({ ...r, email: (profs ?? []).find((p) => p.id === r.user_id)?.email ?? "" }));
}
