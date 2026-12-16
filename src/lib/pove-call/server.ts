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
import { cleanMember, consentText, isChild } from "@/lib/family/members";
import { MED_SLUGS } from "@/lib/meds/formulary";
import { assignDependant } from "@/lib/families/server";
import { applyCallActions, familyNames, summaryExtras } from "./agent";
import { clearMemory, updateMemory } from "./memory";
import { saveIntake } from "./intake";
import { SUMMARY_PROMPT, SYSTEM_PROMPT, turnNote } from "./prompt";
import { APP_LINKS, asSummary, cleanNewPeople, CALL_MINUTES, cleanUtterance, DEFAULT_MINUTE_PRICE, expired, MAX_TURNS, PERSON_RELATIONS, POVE_GREETING, POVE_GUEST_GREETING, secondsLeft, topupMinutes, usedSeconds, type SeeDoctor, type Summary, type Turn } from "./util";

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
}

export async function callSettings(): Promise<CallSettings> {
  // No database (or before SQL 39): use the defaults, never break a page.
  const { data, error } = await Promise.resolve().then(() => db().from("booking_settings").select("pove_minute_price").eq("id", 1).maybeSingle())
    .catch(() => ({ data: null, error: true }));
  if (error || !data) return { price: DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES }; // before SQL 39
  return { price: data.pove_minute_price ?? DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES };
}
export async function saveCallSettings(price: number) {
  const p = Math.min(10_000, Math.max(0, Math.round(price) || 0));
  // No free starter minutes any more: keep the old setting at 0 as well.
  const { error } = await db().from("booking_settings").update({ pove_minute_price: p, pove_free_minutes: 0 }).eq("id", 1);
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

/** Dr. Pove opens the call. Someone not logged in gets a greeting that asks who they are. */
const opening = (guest = false): Turn[] => [{ role: "assistant", text: guest ? POVE_GUEST_GREETING : POVE_GREETING, at: new Date().toISOString() }];

/* ---------------------------------------------------------------- Call time */

/** Seconds of call time someone has left. */
export async function creditOf(userId: string): Promise<number> {
  if (!(await creditReady())) return 0;
  const { data } = await db().from("pove_credits").select("seconds").eq("user_id", userId).maybeSingle();
  return (data as { seconds: number } | null)?.seconds ?? 0;
}

/** Buy call time: any whole number of minutes from 5 to 60, at the admin's price per minute. Returns the Paystack page. */
export async function startTopup(user: { id: string; email: string }, minutesRaw: unknown, back = "/account/dr-pove"): Promise<string> {
  const minutes = topupMinutes(minutesRaw);
  if (!minutes) throw new Error("Please pick between 5 and 60 minutes.");
  const { price } = await callSettings();
  if (price === 0) throw new Error("Calls are free right now: no need to add minutes.");
  if (!paystackConfigured()) throw new Error("Payments for Dr. Pove aren't switched on yet. Please try again later.");
  if (!(await creditReady())) throw new Error("Adding minutes isn't ready yet. Please try again later.");
  if (!/\S+@\S+\.\S+/.test(user.email)) throw new Error("Please enter your email for the receipt.");
  const reference = `PT-${randomToken(9)}`;
  const amountKobo = price * minutes * 100;
  const row = { user_id: user.id, reference, seconds: minutes * 60, amount_kobo: amountKobo };
  // The receipt email is kept too (after SQL 40), so the admin can see who paid before they have an account.
  let { error } = await db().from("pove_topups").insert({ ...row, email: user.email.toLowerCase() });
  if (error) ({ error } = await db().from("pove_topups").insert(row));
  if (error) throw new Error("Couldn't start the payment. Please try again.");
  const tx = await initializeTransaction({
    email: user.email, amountKobo, reference, callbackUrl: `${site.siteUrl}${back}?topup=${reference}`,
    metadata: { purpose: "dr_pove_time", custom_fields: [{ display_name: "Product", variable_name: "product", value: `${minutes} minutes with Dr. Pove` }] },
  });
  return tx.authorization_url;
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
export async function startCall(user: { id: string; email: string; guest?: boolean }): Promise<{ id: string; url?: string; needTime?: boolean }> {
  if (!aiConfigured()) throw new Error("Dr. Pove isn't switched on yet.");
  const { price, minutes } = await callSettings();
  const free = price === 0;
  let row: Record<string, unknown>;
  if (free) row = { minutes, amount_kobo: 0 };
  else {
    if (!(await creditReady())) throw new Error("Calls with Dr. Pove aren't ready yet. Please try again later.");
    // A call already going (another tab, or tapped twice): go back to it, so the same minutes
    // can't be used by two calls at once. A started call is "live" until 3 minutes after the last words.
    const { data: open } = await db().from("dr_pove_calls").select("id, status, transcript").eq("user_id", user.id).eq("credit", true)
      .in("status", ["paid", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const left = await creditOf(user.id);
    if (open?.status === "active" && Date.now() - lastSaid(open.transcript as Turn[]) < 3 * 60_000) return { id: open.id };
    if (left < 60) return { id: "", needTime: true };
    if (open?.status === "paid") {
      await db().from("dr_pove_calls").update({ minutes: Math.floor(left / 60), transcript: opening(user.guest) }).eq("id", open.id);
      return { id: open.id };
    }
    row = { minutes: Math.max(1, Math.floor(left / 60)), amount_kobo: 0, credit: true };
  }
  const { data, error } = await db().from("dr_pove_calls").insert({
    ...row, user_id: user.id, reference: `PC-${randomToken(9)}`, status: "paid", paid_at: new Date().toISOString(), transcript: opening(user.guest),
  }).select("id").single();
  if (error || !data) throw new Error("Couldn't start the call. Please try again.");
  // Dr. Pove reads up on the patient while the call connects (the first time, or when something changed).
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
  patient_details: z.object({ full_name: z.string(), sex: z.enum(["male", "female", "unknown"]), age: z.number().int() }),
  med_facts: z.object({
    for_person: z.string(), age_years: z.number().int(), age_months: z.number().int(), sex: z.enum(["male", "female", "unknown"]),
    pregnant: z.enum(["yes", "no", "maybe", "not_asked"]), breastfeeding: z.enum(["yes", "no", "not_asked"]),
    allergies: z.array(z.string()), no_allergies: z.boolean(), conditions: z.array(z.string()), no_conditions: z.boolean(), medicines: z.array(z.string()), no_medicines: z.boolean(),
  }),
  medicines: z.array(z.object({ slug: z.enum(MED_SLUGS), reason: z.string() })),
  med_review: z.array(z.string()),
  new_people: z.array(z.object({ name: z.string(), relation: z.enum(PERSON_RELATIONS), sex: z.enum(["male", "female", "unknown"]), age_years: z.number().int(), family: z.string() })),
});

/** The call opens with Dr. Pove's greeting, so a short "connected" line comes first (the API wants a person to speak first). */
const asMessages = (t: Turn[]) => [{ role: "user" as const, content: "(The call has connected.)" }, ...t.map((x) => ({ role: x.role, content: x.text }))];

/** Checks before Dr. Pove answers. Throws a message the patient can read if the call can't go on. */
export function prepareTurn(call: Call, textRaw: string) {
  if (!aiConfigured()) throw new Error("Dr. Pove isn't switched on yet.");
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
 * One back-and-forth, streamed: Dr. Pove's words arrive as he thinks of them, so the phone can start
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

/**
 * Write the summary for a call: fast mode first, then a normal-speed try with more time, so a long
 * call still gets its plan. Null if the patient said nothing or both tries failed.
 */
async function writeSummary(call: Call): Promise<Summary | null> {
  const userTurns = call.transcript.filter((t) => t.role === "user").length;
  if (userTurns < 1 || !aiConfigured()) return null;
  const transcript = call.transcript.map((t) => `${t.role === "user" ? "Patient" : "Dr. Pove"}: ${t.text}`).join("\n");
  const extras = await summaryExtras(call.user_id).catch(() => "");
  for (const fast of [true, false]) {
    try {
      const client = new Anthropic({ timeout: fast ? 90_000 : 150_000, maxRetries: 0 });
      const msg = await client.beta.messages.parse({
        model: MODEL, max_tokens: 3000,
        ...(fast ? { speed: "fast" as const } : {}),
        output_config: { effort: "low", format: betaZodOutputFormat(SummarySchema) },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: SUMMARY_PROMPT,
        messages: [{ role: "user", content: `${extras}\n\nTHE CALL:\n${transcript}` }],
      });
      if (msg.stop_reason === "refusal") return null;
      const out = (msg.parsed_output as Summary | null) ?? null;
      if (out) return out;
    } catch (e) { console.error(`[dr-pove summary${fast ? " fast" : ""}]`, (e as Error).message); }
  }
  return null;
}

/** Turn a written summary into what the patient keeps: their details, loved ones, checklist, tests, plan. */
async function keepSummary(call: Call, raw: Summary | null, ended: string): Promise<{ summary: Summary | null; seeDoctor: SeeDoctor | null }> {
  let summary = raw;
  let seeDoctor: SeeDoctor | null = null;
  // Who the patient is, from what they said: saved so their account knows them (and Dr. Pove won't ask again).
  const details = (summary as (Summary & { patient_details?: unknown }) | null)?.patient_details;
  if (details && typeof details === "object") {
    await saveIntake(call.user_id, details as Record<string, unknown>).catch((e) => console.error("[dr-pove intake]", (e as Error).message));
    delete (summary as { patient_details?: unknown }).patient_details;
  }
  // Loved ones the call was about: offered on the summary, never saved without the patient.
  if (summary) {
    const people = cleanNewPeople(summary.new_people, await familyNames(call.user_id).catch(() => []));
    if (people.length) summary.new_people = people; else delete summary.new_people;
  }
  if (summary) seeDoctor = call.urgent ? "emergency" : summary.see_doctor;
  else if (call.urgent) seeDoctor = "emergency";
  if (summary && call.urgent) summary = { ...summary, see_doctor: "emergency" };
  // Do what the patient asked for: checklist items, tests, corrected answers.
  if (summary) {
    const doneAfter = await applyCallActions(call.user_id, call.id, summary, seeDoctor, ended);
    summary = { ...summary, done_after: doneAfter };
  }
  return { summary, seeDoctor };
}

/**
 * Finish the call and write the summary the patient keeps. Safe to call twice. The call stops (and its
 * time is counted) first, so a slow summary never costs the patient anything.
 */
export async function endCall(call: Call): Promise<Call> {
  if (call.status === "ended") return call;
  const ended = new Date().toISOString();
  // Claim the call: only one ending writes the summary, even if two arrive together.
  const { data: claimed } = await db().from("dr_pove_calls").update({ status: "ended", ended_at: ended }).eq("id", call.id).in("status", ["paid", "active"]).select("id");
  if (!claimed?.length) return (await callOf(call.user_id, call.id)) ?? call;
  await chargeCall(call, usedSeconds({ ...call, ended_at: ended }));
  const { summary, seeDoctor } = await keepSummary(call, await writeSummary(call), ended);
  await db().from("dr_pove_calls").update({ summary, see_doctor: seeDoctor }).eq("id", call.id);
  // Then Dr. Pove updates his notes on the patient with what was said.
  if (call.transcript.some((t) => t.role === "user")) after(() => updateMemory(call.user_id, { transcript: call.transcript }).then(() => undefined, () => undefined));
  return { ...call, status: "ended", ended_at: ended, summary, see_doctor: seeDoctor };
}

/** A finished call long enough for a summary, whose summary couldn't be written: try again. */
export const summaryMissing = (c: Call) => c.status === "ended" && !asSummary(c.summary) && c.transcript.some((t) => t.role === "user");
export async function retrySummary(call: Call): Promise<boolean> {
  if (!summaryMissing(call)) return false;
  const raw = await writeSummary(call);
  if (!raw) return false;
  // Someone else may have finished it meanwhile: never do the call's actions twice.
  const now = await callOf(call.user_id, call.id);
  if (!now || !summaryMissing(now)) return true;
  const { summary, seeDoctor } = await keepSummary(call, raw, call.ended_at ?? new Date().toISOString());
  await db().from("dr_pove_calls").update({ summary, see_doctor: seeDoctor }).eq("id", call.id);
  return true;
}

/**
 * The patient left the browser and came back: the call was paused while they were away, so the time
 * away isn't counted. Only quiet time counts as away (nothing said meanwhile), at most 10 minutes.
 * Returns the seconds left.
 */
export async function resumeCall(call: Call, awaySec: number): Promise<number> {
  if (call.status !== "active" || !call.started_at) return secondsLeft(call.started_at, call.minutes);
  const quiet = Math.floor((Date.now() - lastSaid(call.transcript)) / 1000);
  const gap = Math.max(0, Math.min(Math.floor(awaySec), quiet, 600));
  if (gap < 3) return secondsLeft(call.started_at, call.minutes);
  const started = new Date(Date.parse(call.started_at) + gap * 1000).toISOString();
  await db().from("dr_pove_calls").update({ started_at: started }).eq("id", call.id).eq("started_at", call.started_at);
  return secondsLeft(started, call.minutes);
}

/**
 * Calls left open (the screen went off, the tab was closed): finish them once their time is up or nobody
 * has spoken for 10 minutes, so the patient still gets the summary and plan.
 */
export async function closeStaleCalls(userId: string): Promise<number> {
  const { data } = await db().from("dr_pove_calls").select(await cols()).eq("user_id", userId).eq("status", "active").limit(5);
  let n = 0;
  for (const c of (data ?? []) as unknown as Call[]) {
    const quiet = Date.now() - lastSaid(c.transcript) > 10 * 60_000;
    if (expired(c.started_at, c.minutes) || quiet) { await endCall(c).catch((e) => console.error("[dr-pove close]", (e as Error).message)); n++; }
  }
  return n;
}

export const callSummary = (c: Call) => asSummary(c.summary);

/**
 * Delete finished calls (one, or all of them): the words, the summary and the record. Items they put on
 * the checklist stay, as they're the patient's own. Dr. Pove's notes are written again without them.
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
  // What Dr. Pove learned: wiped now, then rebuilt only from the calls that are left.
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


/* ---------------------------------------------------------------- People from a call */

/**
 * Save someone the call was about to My family, once the patient has checked their details and ticked
 * the consent box. Optionally puts them in one of the patient's families. Returns the new profile's id.
 */
export async function savePersonFromCall(userId: string, callId: string, index: number, input: { member: unknown; consent: boolean; familyId: string }): Promise<string> {
  const call = await callOf(userId, callId);
  const s = call ? asSummary(call.summary) : null;
  const person = s?.new_people?.[index];
  if (!call || !s || !person) throw new Error("We couldn't find that person. Please refresh the page.");
  if (person.saved_id) return person.saved_id;
  const m = cleanMember(input.member);
  if (!m) throw new Error("Please check the name, date of birth and sex.");
  if (!input.consent) throw new Error("Please tick the box to confirm.");
  const { data, error } = await db().from("family_members")
    .insert({ ...m, owner_id: userId, consent: consentText(m.name, isChild(m.dob)), consent_at: new Date().toISOString() })
    .select("id").single();
  if (error || !data) { console.error("[pove person]", error?.message); throw new Error("We couldn't save that just now. Please try again."); }
  if (ID_OK.test(input.familyId)) await assignDependant(userId, data.id, input.familyId).catch(() => undefined);
  const people = s.new_people!.map((p, i) => (i === index ? { ...p, name: m.name, saved_id: data.id as string } : p));
  await db().from("dr_pove_calls").update({ summary: { ...s, new_people: people } }).eq("id", call.id).eq("user_id", userId);
  return data.id as string;
}
