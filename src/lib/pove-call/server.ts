import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { site } from "@/config/site";
import { looksUrgent } from "@/lib/doctors/util";
import { initializeTransaction, paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { patientContext } from "./brief";
import { cleanMember, consentText, isChild } from "@/lib/family/members";
import { assignDependant } from "@/lib/families/server";
import { applyCallActions, familyNames, summaryExtras } from "./agent";
import { clearMemory, updateMemory } from "./memory";
import { openReview } from "@/lib/doctors/reviews";
import { linkCustomer, networkSettings, orgForBuyer, type Partner } from "@/lib/partners";
import { splitFor } from "@/lib/network";
import { saveIntake } from "./intake";
import { parseSummaryText, SUMMARY_SHAPE } from "./summary-schema";
import { chatNote, SUMMARY_PROMPT, SYSTEM_PROMPT, turnNote } from "./prompt";
import { asSummary, chatMinutes, CHAT_MAX_MESSAGES, CHAT_QUIET_MINUTES, CHAT_WINDOW_MINUTES, cleanNewPeople, CALL_MINUTES, DEFAULT_CHAT_MINUTES, POVE_CHAT_GREETING, POVE_GUEST_CHAT_GREETING, userMessages, cleanUtterance, DEFAULT_MINUTE_PRICE, expired, MAX_TURNS, POVE_GREETING, POVE_GUEST_GREETING, secondsLeft, topupMinutes, usedSeconds, type SeeDoctor, type Summary, type Turn } from "./util";

const db = () => supabaseAdmin();
const ID_OK = /^[0-9a-f-]{36}$/i;
const MODEL = "claude-opus-5-5";

export interface Call { id: string; user_id: string; reference: string | null; amount_kobo: number; status: "pending" | "paid" | "active" | "ended" | "failed"; minutes: number; transcript: Turn[]; summary: Summary | null; urgent: boolean; see_doctor: SeeDoctor | null; created_at: string; paid_at: string | null; started_at: string | null; ended_at: string | null; credit?: boolean; charged_seconds?: number; mode?: "call" | "chat" }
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
/** Text chats need SQL 50 (the mode column). Checked the same way. */
let chatCheck: { at: number; ok: Promise<boolean> } | null = null;
export function chatReady(): Promise<boolean> {
  if (!chatCheck || Date.now() - chatCheck.at > 300_000) {
    const ok = Promise.resolve(db().from("dr_pove_calls").select("mode").limit(1)).then((r) => !r.error, () => false);
    chatCheck = { at: Date.now(), ok };
    return ok;
  }
  return chatCheck.ok;
}
const cols = async () => {
  const [credit, chat] = await Promise.all([creditReady(), chatReady()]);
  return `${BASE_COLS}${credit ? ", credit, charged_seconds" : ""}${chat ? ", mode" : ""}`;
};
export const isChat = (c: Pick<Call, "mode">) => c.mode === "chat";

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const voiceConfigured = () => Boolean(process.env.ELEVENLABS_API_KEY);

/* ---------------------------------------------------------------- Settings */

export interface CallSettings {
  /** Naira per minute of call time. 0 makes calls free, at `minutes` each. */
  price: number;
  minutes: number;
  /** Minutes one text chat uses (SQL 50). 0 makes chats free. */
  chatMinutes: number;
}

export async function callSettings(): Promise<CallSettings> {
  // No database (or before SQL 39): use the defaults, never break a page.
  const { data, error } = await Promise.resolve().then(() => db().from("booking_settings").select("pove_minute_price").eq("id", 1).maybeSingle())
    .catch(() => ({ data: null, error: true }));
  // Minutes per chat are read on their own, so the price still works before SQL 50.
  const chat = await Promise.resolve().then(() => db().from("booking_settings").select("pove_chat_minutes").eq("id", 1).maybeSingle())
    .then((r) => (r.error || !r.data ? DEFAULT_CHAT_MINUTES : chatMinutes(r.data.pove_chat_minutes ?? DEFAULT_CHAT_MINUTES)), () => DEFAULT_CHAT_MINUTES);
  if (error || !data) return { price: DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES, chatMinutes: chat }; // before SQL 39
  return { price: data.pove_minute_price ?? DEFAULT_MINUTE_PRICE, minutes: CALL_MINUTES, chatMinutes: chat };
}
export async function saveCallSettings(price: number, chat?: number) {
  const p = Math.min(10_000, Math.max(0, Math.round(price) || 0));
  // No free starter minutes any more: keep the old setting at 0 as well.
  const { error } = await db().from("booking_settings").update({ pove_minute_price: p, pove_free_minutes: 0 }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 39 been run?");
  if (chat !== undefined && Number.isFinite(chat)) {
    const { error: e2 } = await db().from("booking_settings").update({ pove_chat_minutes: chatMinutes(chat) }).eq("id", 1);
    if (e2) throw new Error("The price is saved, but not the minutes per chat. Has SQL 50 been run?");
  }
}

/**
 * The price per minute this person pays, and the organisation in the Poveon Network they belong to
 * (SQL 52). Someone with no organisation pays Poveon's own price. A chat costs chatMinutes of it.
 */
export async function pricingFor(userId: string | null, pageCode?: string | null): Promise<CallSettings & { org: Partner | null }> {
  const settings = await callSettings();
  if (settings.price === 0) return { ...settings, org: null }; // free for everyone
  const org = await orgForBuyer(userId, pageCode).catch(() => null);
  if (!org) return { ...settings, org: null };
  const { pricePerMinute } = splitFor(1, org, settings.price, await networkSettings());
  return { ...settings, price: pricePerMinute, org };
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

/** Pove opens the call. Someone not logged in gets a greeting that asks who they are. */
const chatOpening = (guest = false): Turn[] => [{ role: "assistant", text: guest ? POVE_GUEST_CHAT_GREETING : POVE_CHAT_GREETING, at: new Date().toISOString() }];
const opening = (guest = false): Turn[] => [{ role: "assistant", text: guest ? POVE_GUEST_GREETING : POVE_GREETING, at: new Date().toISOString() }];

/* ---------------------------------------------------------------- Call time */

/** Seconds of call time someone has left. */
export async function creditOf(userId: string): Promise<number> {
  if (!(await creditReady())) return 0;
  const { data } = await db().from("pove_credits").select("seconds").eq("user_id", userId).maybeSingle();
  return (data as { seconds: number } | null)?.seconds ?? 0;
}

/** Buy call time: any whole number of minutes from 5 to 60, at the admin's price per minute. Returns the Paystack page. */
export async function startTopup(user: { id: string; email: string }, minutesRaw: unknown, back = "/account/dr-pove", pageCode?: string | null): Promise<string> {
  const minutes = topupMinutes(minutesRaw);
  if (!minutes) throw new Error("Please pick between 5 and 60 minutes.");
  const { price: standard } = await callSettings();
  if (standard === 0) throw new Error("Calls are free right now: no need to add minutes.");
  if (!paystackConfigured()) throw new Error("Payments for Pove aren't switched on yet. Please try again later.");
  if (!(await creditReady())) throw new Error("Adding minutes isn't ready yet. Please try again later.");
  if (!/\S+@\S+\.\S+/.test(user.email)) throw new Error("Please enter your email for the receipt.");
  const reference = `PT-${randomToken(9)}`;
  // Poveon Network (SQL 52): the customer's organisation sets the price, and its share is split off.
  const org = await orgForBuyer(user.id, pageCode).catch(() => null);
  const split = splitFor(minutes, org, standard, await networkSettings());
  const amountKobo = split.amountKobo;
  const row = { user_id: user.id, reference, seconds: minutes * 60, amount_kobo: amountKobo };
  const splitCols = org ? { price_per_minute: split.pricePerMinute, base_fee_kobo: split.baseKobo, org_share_kobo: split.orgKobo, org_paid_direct: split.direct } : { price_per_minute: split.pricePerMinute, base_fee_kobo: split.baseKobo, org_share_kobo: 0 };
  // The receipt email is kept too (after SQL 40), so the admin can see who paid before they have an account.
  // Came from an organisation (QR code, its page, or its customer): credit it with the payment.
  const email = user.email.toLowerCase();
  const partner = org?.id ?? null;
  let { error } = await db().from("pove_topups").insert({ ...row, email, ...(partner ? { partner_id: partner } : {}), ...splitCols });
  // Before SQL 52 the split columns don't exist. Then the organisation's share can't be split off: charge Poveon's price.
  if (error && org && amountKobo !== standard * minutes * 100) throw new Error("Couldn't start the payment. Please try again later.");
  if (error) ({ error } = await db().from("pove_topups").insert({ ...row, email, ...(partner ? { partner_id: partner } : {}) }));
  if (error && partner) ({ error } = await db().from("pove_topups").insert({ ...row, email }));
  if (error) ({ error } = await db().from("pove_topups").insert(row));
  if (error) throw new Error("Couldn't start the payment. Please try again.");
  const tx = await initializeTransaction({
    email: user.email, amountKobo, reference, callbackUrl: `${site.siteUrl}${back}?topup=${reference}`,
    metadata: { purpose: "dr_pove_time", custom_fields: [{ display_name: "Product", variable_name: "product", value: `${minutes} minutes with Pove` }, ...(org ? [{ display_name: "Provider", variable_name: "provider", value: org.name }] : [])] },
    ...(split.direct && org?.paystack_subaccount ? { split: { subaccount: org.paystack_subaccount, chargeKobo: split.baseKobo } } : {}),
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
  const { data: t } = await db().from("pove_topups").select("id, user_id, seconds, amount_kobo, status, partner_id").eq("reference", reference).maybeSingle();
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
    // Their first purchase through an organisation makes them its customer (SQL 52).
    if (t.partner_id) await linkCustomer(t.user_id, t.partner_id);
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
  if (!aiConfigured()) throw new Error("Pove isn't switched on yet.");
  const { price, minutes } = await callSettings();
  const free = price === 0;
  let row: Record<string, unknown>;
  if (free) row = { minutes, amount_kobo: 0 };
  else {
    if (!(await creditReady())) throw new Error("Calls with Pove aren't ready yet. Please try again later.");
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
  const call = { ...row, user_id: user.id, reference: `PC-${randomToken(9)}`, status: "paid", paid_at: new Date().toISOString(), transcript: opening(user.guest) };
  // The organisation in the Poveon Network this person belongs to (or whose QR code they scanned) gets the credit.
  const partner = (await orgForBuyer(user.id).catch(() => null))?.id ?? null;
  let { data, error } = await db().from("dr_pove_calls").insert({ ...call, ...(partner ? { partner_id: partner } : {}) }).select("id").single();
  if (error && partner) ({ data, error } = await db().from("dr_pove_calls").insert(call).select("id").single());
  if (error || !data) throw new Error("Couldn't start the call. Please try again.");
  // Pove reads up on the patient while the call connects (the first time, or when something changed).
  after(() => updateMemory(user.id).then(() => undefined, () => undefined));
  return { id: data.id };
}

/**
 * Start a text chat. It uses the admin's minutes per chat straight away (free when calls are free or
 * the setting is 0), however long it lasts. A chat already open is returned instead, so a double tap
 * never pays twice.
 */
export async function startChat(user: { id: string; guest?: boolean }): Promise<{ id: string; needTime?: boolean }> {
  if (!aiConfigured()) throw new Error("Pove isn't switched on yet.");
  if (!(await chatReady())) throw new Error("Chatting with Pove isn't ready yet. Please try again later.");
  const { price, chatMinutes: mins } = await callSettings();
  const cost = price === 0 ? 0 : mins * 60;
  const { data: open } = await db().from("dr_pove_calls").select("id, transcript, started_at, created_at").eq("user_id", user.id).eq("mode", "chat")
    .in("status", ["paid", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (open) {
    const last = Math.max(lastSaid(open.transcript as Turn[]), Date.parse(open.created_at as string) || 0);
    if (Date.now() - last < CHAT_QUIET_MINUTES * 60_000) return { id: open.id as string };
  }
  if (cost > 0) {
    if (!(await creditReady())) throw new Error("Chatting with Pove isn't ready yet. Please try again later.");
    if ((await creditOf(user.id)) < cost) return { id: "", needTime: true };
  }
  const row = { user_id: user.id, mode: "chat", credit: false, minutes: CHAT_WINDOW_MINUTES, amount_kobo: 0, charged_seconds: cost,
    reference: `PC-${randomToken(9)}`, status: "paid", paid_at: new Date().toISOString(), transcript: chatOpening(user.guest) };
  const partner = (await orgForBuyer(user.id).catch(() => null))?.id ?? null;
  let { data, error } = await db().from("dr_pove_calls").insert({ ...row, ...(partner ? { partner_id: partner } : {}) }).select("id").single();
  if (error && partner) ({ data, error } = await db().from("dr_pove_calls").insert(row).select("id").single());
  if (error || !data) throw new Error("Couldn't start the chat. Please try again.");
  if (cost > 0) {
    const { error: e } = await db().rpc("pove_credit_add", { p_user: user.id, p_delta: -cost });
    if (e) {
      await db().from("dr_pove_calls").delete().eq("id", data.id);
      throw new Error("Couldn't start the chat. Please try again.");
    }
  }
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

/** The call opens with Pove's greeting, so a short "connected" line comes first (the API wants a person to speak first). */
const asMessages = (t: Turn[], chat = false) => [{ role: "user" as const, content: chat ? "(The chat has opened.)" : "(The call has connected.)" }, ...t.map((x) => ({ role: x.role, content: x.text }))];

/** Checks before Pove answers. Throws a message the patient can read if the call can't go on. */
export function prepareTurn(call: Call, textRaw: string) {
  if (!aiConfigured()) throw new Error("Pove isn't switched on yet.");
  const chat = isChat(call);
  if (call.status !== "paid" && call.status !== "active") throw new Error(chat ? "This chat has finished." : "This call has ended.");
  if (expired(call.started_at, call.minutes)) throw new Error(chat ? "This chat has been open for a day, so it has closed. Tap Finish to get your plan." : "This call's time is up.");
  const text = cleanUtterance(textRaw);
  if (!text) throw new Error(chat ? "Please type a message." : "I didn't catch that. Please try again.");
  if (chat ? userMessages(call.transcript) >= CHAT_MAX_MESSAGES : call.transcript.length >= MAX_TURNS) throw new Error(chat ? "This chat has reached its message limit. Tap Finish to get your plan." : "This call has reached its limit.");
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
 * One back-and-forth, streamed: Pove's words arrive as he thinks of them, so the phone can start
 * speaking the first sentence straight away. Fast mode first; if that stalls before any words, a
 * normal-speed try. The patient always gets an answer, and never a guess.
 */
export async function* streamTurn(prep: ReturnType<typeof prepareTurn>): AsyncGenerator<TurnEvent> {
  const { call, text, startedAt } = prep;
  const urgentHint = looksUrgent(text);
  const left = secondsLeft(startedAt, call.minutes);
  const transcript: Turn[] = [...call.transcript, { role: "user", text, at: new Date().toISOString() }];
  const context = await patientContext(call.user_id, call.id).catch(() => "");
  const chat = isChat(call);
  const note = chat ? chatNote({ messagesLeft: CHAT_MAX_MESSAGES - userMessages(transcript), urgentHint }) : turnNote({ minutesLeft: Math.max(1, Math.ceil(left / 60)), urgentHint });

  // People type slowly, so a chat keeps what Pove has read for an hour, not 5 minutes: a slow reply
  // doesn't make him read everything again at full price. A call's replies come within seconds.
  const cache = chat ? { type: "ephemeral" as const, ttl: "1h" as const } : { type: "ephemeral" as const };
  let full = "", sent = 0;
  // Two tries if the first stalls before any words. (Fast mode isn't on for this account, so both are normal speed.)
  for (const fast of [false, false]) {
    if (sent) break;
    const ac = new AbortController();
    let timer = setTimeout(() => ac.abort(), 20_000); // until the first words
    try {
      const stream = new Anthropic({ maxRetries: 0 }).beta.messages.stream({
        model: MODEL, max_tokens: 2500, // his silent thinking counts too: room so the reply (and its question) is never cut off
        cache_control: cache,
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: [{ type: "text", text: SYSTEM_PROMPT }, ...(context ? [{ type: "text" as const, text: context, cache_control: cache }] : [])],
        messages: [...asMessages(transcript, chat), { role: "system" as const, content: note }],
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
      if (msg.stop_reason === "max_tokens") console.error("[dr-pove turn] reply cut off at the length limit");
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
  const transcript = call.transcript.map((t) => `${t.role === "user" ? "Patient" : "Pove"}: ${t.text}`).join("\n");
  const extras = await summaryExtras(call.user_id).catch(() => "");
  // Two tries. The shape is described in the prompt and checked in code (see summary-schema.ts).
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const client = new Anthropic({ timeout: 120_000, maxRetries: 1 });
      const msg = await client.beta.messages.create({
        model: MODEL, max_tokens: 4000,
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: `${SUMMARY_PROMPT}\n\nREPLY FORMAT: one JSON object only, no other words, following this JSON Schema exactly (every field present; empty lists, "" or 0 when unknown):\n${SUMMARY_SHAPE}`,
        messages: [{ role: "user", content: `${extras}\n\n${isChat(call) ? "THE CHAT (typed, not spoken; treat it exactly like a call):" : "THE CALL:"}\n${transcript}` }],
      });
      if (msg.stop_reason === "refusal") return null;
      const text = msg.content.map((c) => (c.type === "text" ? c.text : "")).join("");
      const out = parseSummaryText(text);
      if (out) return out;
      console.error("[dr-pove summary] unreadable reply", msg.stop_reason, text.slice(0, 200));
    } catch (e) { console.error("[dr-pove summary]", (e as Error).message); }
  }
  return null;
}

/** Turn a written summary into what the patient keeps: their details, loved ones, checklist, tests, plan. */
async function keepSummary(call: Call, raw: Summary | null, ended: string): Promise<{ summary: Summary | null; seeDoctor: SeeDoctor | null }> {
  let summary = raw;
  let seeDoctor: SeeDoctor | null = null;
  // Who the patient is, from what they said: saved so their account knows them (and Pove won't ask again).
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
  // Then Pove updates his notes on the patient with what was said.
  if (call.transcript.some((t) => t.role === "user")) after(() => updateMemory(call.user_id, { transcript: call.transcript }).then(() => undefined, () => undefined));
  // A doctor on the panel reviews it.
  if (summary) after(() => openReview(call.id).catch((e) => console.error("[reviews]", (e as Error).message)));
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
  if (summary) after(() => openReview(call.id).catch(() => undefined));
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
    const quiet = Date.now() - lastSaid(c.transcript) > (isChat(c) ? CHAT_QUIET_MINUTES : 10) * 60_000;
    if (expired(c.started_at, c.minutes) || quiet) { await endCall(c).catch((e) => console.error("[dr-pove close]", (e as Error).message)); n++; }
  }
  return n;
}

export const callSummary = (c: Call) => asSummary(c.summary);

/**
 * Delete finished calls (one, or all of them): the words, the summary and the record. Items they put on
 * the checklist stay, as they're the patient's own. Pove's notes are written again without them.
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
  // What Pove learned: wiped now, then rebuilt only from the calls that are left.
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
