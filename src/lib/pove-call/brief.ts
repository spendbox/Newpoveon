import "server-only";
import { gatherFacts } from "./facts";
import { adminNotes, poveonGuide } from "./knowledge";
import { memoryForCall, memoryText } from "./memory";
import { formularyText } from "@/lib/meds/formulary";
import { healthLines, medSettings } from "@/lib/meds/server";

/**
 * Everything Dr. Pove reads before he speaks: what Poveon is and can do, the latest facts about the
 * patient, and his own notes from before. Built once per call and reused for every turn, so the
 * AI sees the exact same text each time (it can reuse what it read, which keeps replies fast).
 */
const TTL = 20 * 60_000;
const cache = new Map<string, { at: number; text: string; withMemory: boolean }>();

const HOW_TO_USE = `HOW TO USE WHAT YOU KNOW
- You already know this person. Greet them like a doctor who remembers them, and connect the dots: link their complaint to their health check, numbers, earlier calls, family history and your notes (for example headaches with high blood pressure, tiredness with possible diabetes, poor sleep with low mood).
- Use their age, sex, weight, BMI, blood pressure and conditions in your clinical judgement. Never ask for something already listed; confirm it instead ("Your check says you sleep 5 to 6 hours and snore loudly. Is that still true?"). If the check is more than 3 months old, mention its date.
- Only ask what you don't know: when it started, how bad it is, new symptoms, what changed.
- If your notes say to follow up on something (a doctor visit, a test, a reading), ask about it early, kindly.
- Check-ins that are DUE and urgent tests are worth a short mention near the end, not at the start of a worrying complaint.
- When they ask about a family member, use what you know about that person (age, sex, genotype, their check, what's due) and their link to the patient (for example a parent's diabetes raises the patient's own risk). Make clear who you are talking about.
- When it helps, suggest a test from their Tests list or one worth doing, and say why. Say it will be added to their checklist.
- Only mention what is relevant. Never read the list out. Never treat a screening estimate as a diagnosis, and never say a result is fine if their symptoms say otherwise.`;

export async function patientContext(userId: string, callId: string): Promise<string> {
  const hit = cache.get(callId);
  if (hit && Date.now() - hit.at < TTL && hit.withMemory) return hit.text;
  const [facts, memory, notes, health, meds] = await Promise.all([
    gatherFacts(userId, callId),
    memoryForCall(userId).catch(() => null),
    adminNotes().catch(() => ""),
    healthLines(userId).catch(() => ""),
    medSettings().catch(() => undefined),
  ]);
  const text = [
    poveonGuide(),
    notes ? `LATEST NEWS FROM THE POVEON TEAM (trust this over the guide above if they differ)\n${notes}` : "",
    `WHAT YOU KNOW ABOUT THIS PATIENT (from their Poveon account; they agreed to share it with you)\n${facts.text}`,
    health,
    formularyText(meds),
    memory ? memoryText(memory) : "YOUR NOTES ON THIS PATIENT: none yet. This is your first call with them.",
    HOW_TO_USE,
  ].filter(Boolean).join("\n\n");
  // If the notes weren't ready, keep the text for this turn only and look again next turn.
  cache.set(callId, { at: Date.now(), text, withMemory: !!memory || !!hit });
  for (const [k, v] of cache) if (Date.now() - v.at > TTL) cache.delete(k);
  return text;
}
