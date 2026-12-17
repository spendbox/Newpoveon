import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { gatherFacts } from "./facts";
import type { Turn } from "./util";

/**
 * Dr. Pove's memory: his own notes about each patient, like a doctor's file. The first time, he reads
 * everything the app knows (health check, check-ins, family, earlier calls) and writes it. After
 * every call he reads the conversation and updates it. It is read at the start of every call.
 * Facts the app can work out itself (numbers, results) are sent fresh each call; the memory holds
 * what only a conversation can tell: the story, worries, what was advised and whether it was done.
 */
const MODEL = "claude-opus-5-5";

export const MemorySchema = z.object({
  overview: z.string(),
  conditions: z.array(z.string()),
  symptom_history: z.array(z.object({ when: z.string(), what: z.string(), outcome: z.string() })),
  medicines_reported: z.array(z.string()),
  allergies: z.array(z.string()),
  lifestyle: z.array(z.string()),
  family: z.array(z.object({ who: z.string(), notes: z.string() })),
  worries_and_goals: z.array(z.string()),
  how_to_talk: z.array(z.string()),
  follow_up: z.array(z.string()),
  changes: z.array(z.string()),
});
export type Memory = z.infer<typeof MemorySchema>;

const MEMORY_PROMPT = `You are Dr. Pove, an AI doctor model on the Poveon health app in Nigeria. You keep a private file of notes on each patient, like a careful family doctor, so that every call starts with you already knowing them.
You are given: your current notes (may be empty), everything the app knows about the patient, and sometimes the transcript of the call that just ended. Write the updated notes.

RULES
- Only record what the information or the patient actually said. Never invent, never guess a diagnosis. Mark uncertain things ("possible", "they think").
- Keep what is still true from the old notes; update what changed; drop what is clearly out of date. Dates matter: say when (for example "Dec 2026").
- Be specific and short: one fact per line, plain words. These are notes for you, not the patient.
- Medicines: record only what they said they take, as they said it. Never record advice to start, stop or change one.
- Doctor reviews: a licensed doctor may have reviewed a call (DOCTOR REVIEWS). Their word is final and overrides your own earlier advice: replace what you advised with what they said, record anything they prescribed under medicines_reported (as "prescribed by Dr. X, date"), and add a follow_up to ask how it's going.

FIELDS
- overview: 3 to 5 sentences: who they are, their main health picture, what matters most right now.
- conditions: known conditions (told by a doctor) and screening concerns, with where each came from (for example "High blood pressure: told by a doctor, on treatment (health check Nov 2026)", "Possible sleep apnoea: loud snoring and daytime tiredness (health check)").
- symptom_history: each complaint over time: when, what, and the outcome or advice.
- medicines_reported, allergies, lifestyle (smoking, alcohol, activity, food, sleep, work, stress).
- family: notes on family members they look after or mentioned (who, key health notes, what's due for them).
- worries_and_goals: what they worry about and want.
- how_to_talk: how they like to be spoken to (language, Pidgin, pace, nickname), anything sensitive to handle gently.
- follow_up: things to check on the next call (for example "Ask if they saw a doctor about the headaches", "Ask for the new blood pressure reading").
- changes: changes to their health check answers or decisions made on calls, with dates.`;

export async function loadMemory(userId: string): Promise<{ memory: Memory; sources: string | null; updated_at: string } | null> {
  const { data, error } = await supabaseAdmin().from("pove_memory").select("memory, sources, updated_at").eq("user_id", userId).maybeSingle();
  if (error || !data) return null;
  const parsed = MemorySchema.safeParse(data.memory);
  return parsed.success ? { memory: parsed.data, sources: data.sources, updated_at: data.updated_at } : null;
}

/** The notes as text for a call. Exported for tests. */
export function memoryText(m: Memory): string {
  const list = (title: string, xs: string[]) => (xs.length ? `\n${title}:\n- ${xs.join("\n- ")}` : "");
  return `YOUR NOTES ON THIS PATIENT (your memory from earlier; facts above are newer if they disagree)\n${m.overview}`
    + list("Conditions", m.conditions)
    + list("Complaints over time", m.symptom_history.map((s) => `${s.when}: ${s.what}. ${s.outcome}`))
    + list("Medicines they say they take", m.medicines_reported)
    + list("Allergies", m.allergies)
    + list("Lifestyle", m.lifestyle)
    + list("Family", m.family.map((f) => `${f.who}: ${f.notes}`))
    + list("Their worries and goals", m.worries_and_goals)
    + list("How to talk with them", m.how_to_talk)
    + list("Follow up on", m.follow_up)
    + list("Changes made", m.changes);
}

const inflight = new Map<string, Promise<Memory | null>>();

/** Write or update the notes. With a transcript, the call that just ended is folded in. */
export function updateMemory(userId: string, opts: { transcript?: Turn[]; force?: boolean; fresh?: boolean } = {}): Promise<Memory | null> {
  const running = inflight.get(userId);
  if (running && !opts.transcript && !opts.fresh) return running;
  const job = (async () => {
    if (!process.env.ANTHROPIC_API_KEY) return null;
    // Fresh: start the notes again from what's left (after the patient deleted calls), so nothing deleted is remembered.
    const [facts, old] = await Promise.all([gatherFacts(userId), opts.fresh ? Promise.resolve(null) : loadMemory(userId)]);
    if (!opts.transcript && !opts.force && old && old.sources === facts.fingerprint) return old.memory;
    const call = opts.transcript?.length ? `\n\nTHE CALL THAT JUST ENDED:\n${opts.transcript.map((t) => `${t.role === "user" ? "Patient" : "Dr. Pove"}: ${t.text}`).join("\n")}` : "";
    try {
      const msg = await new Anthropic({ timeout: 60_000, maxRetries: 1 }).beta.messages.parse({
        model: MODEL, max_tokens: 4000,
        output_config: { effort: "low", format: betaZodOutputFormat(MemorySchema) },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: MEMORY_PROMPT,
        messages: [{ role: "user", content: `YOUR CURRENT NOTES:\n${old ? JSON.stringify(old.memory) : "(none yet: this is the first time)"}\n\nWHAT THE APP KNOWS:\n${facts.text}${call}` }],
      });
      if (msg.stop_reason === "refusal" || !msg.parsed_output) return old?.memory ?? null;
      const memory = msg.parsed_output as Memory;
      const now = new Date().toISOString();
      await supabaseAdmin().from("pove_memory").upsert({ user_id: userId, memory, sources: facts.fingerprint, built_at: now, updated_at: now });
      return memory;
    } catch (e) {
      console.error("[pove memory]", (e as Error).message);
      return old?.memory ?? null;
    }
  })();
  inflight.set(userId, job);
  void job.finally(() => { if (inflight.get(userId) === job) inflight.delete(userId); });
  return job;
}

/** The notes for a call: what's saved, or, if none yet, wait a little for the first write. */
export async function memoryForCall(userId: string): Promise<Memory | null> {
  const saved = await loadMemory(userId);
  if (saved) return saved.memory;
  const running = inflight.get(userId);
  if (!running) return null;
  return Promise.race([running, new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
}

/** Forget everything: used when the patient deletes all their calls. The notes are rebuilt next call. */
export async function clearMemory(userId: string) {
  await supabaseAdmin().from("pove_memory").delete().eq("user_id", userId);
}
