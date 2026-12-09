/**
 * Everything the videos can say, written once and reviewed. Each line is recorded ahead of time
 * (see scripts/voice/README.md), so videos start instantly, cost nothing per person and never
 * send anyone's health answers to an outside service. A person's summary is built by picking
 * and joining these lines, never by writing new sentences.
 *
 * Plain relative imports only: the voice script loads this file outside Next.js.
 */
import type { Card } from "../cards/types";

/** Short fingerprint of a sentence. If an admin edits a card, the fingerprint changes and that
 *  card plays with captions only until its voice is recorded again. */
export function fingerprint(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

/** What a card's video says: the step, how to do it, and why it works. */
export function cardSpeech(c: Pick<Card, "title" | "body" | "why">): string {
  const t = c.title.trim();
  return `${/[.?!]$/.test(t) ? t : `${t}.`} ${c.body.trim()} ${c.why.trim()}`;
}

/** Summary lines. Keys are stable: they name the recorded files. */
export const SUMMARY_LINES = {
  intro: "Here's your health, in one minute.",

  "heart-is": "Your heart age is",
  "heart-under": "Your heart age is under",
  "heart-over": "Your heart age is over",
  "heart-older": "That's older than your real age. The good news is, it can come down.",
  "heart-younger": "That's younger than your real age. Lovely.",
  "heart-same": "That's right on track for your age.",

  "good-one": "result is looking good.",
  "good-many": "results are looking good.",
  "look-one": "And one needs a closer look.",
  "look-many": "need a closer look.",
  "look-and": "And",
  "all-good": "Everything we checked is looking good. Keep doing what works for you.",

  "heart-check": "Your heart risk is raised, and it can come down.",
  "heart-act": "Your heart risk is high. Treatment lowers it, so please talk to a doctor.",
  "heart-needbp": "We need a real blood pressure reading to work out your heart age.",
  "heart-history": "After a heart attack or stroke, regular reviews with a doctor matter most.",
  "bp-act": "Your blood pressure is high. Please have it checked again, and talk to a doctor.",
  "bp-check": "You don't know your blood pressure yet. A quick check will tell you.",
  "diabetes-diagnosed": "You live with diabetes, so regular reviews keep you on track.",
  "diabetes-check": "Your diabetes risk is raised. A simple sugar test will tell you more.",
  "diabetes-act": "Your diabetes risk is raised enough to act on. Please get a sugar test. It doesn't mean you have diabetes.",
  "kidney-check": "Your kidneys are worth a simple yearly test.",
  "kidney-disease": "Keep up regular kidney checks with your doctor.",
  "body-check": "Your weight is worth a closer look. Small, steady steps make a real difference.",
  "body-act": "Your weight needs attention. A doctor can help you make a plan.",
  "sleep-check": "You're not getting the sleep your body needs.",
  "sleep-apnoea-medium": "Your sleep answers point to a medium risk of sleep apnoea.",
  "sleep-act": "Your sleep answers point to a high risk of sleep apnoea. Please talk to a doctor.",
  "mood-check": "Your mood has been a little low. Small changes help, and so does talking.",
  "mood-act": "Your mood has been low. Please talk to a doctor. Low mood is very treatable.",
  "anxiety-check": "Worry has been getting to you. That's common, and talking about it helps.",
  "anxiety-act": "Worry has been heavy lately. It's very treatable, and a doctor can help.",
  "wellbeing-check": "Your wellbeing has been lower than usual. Small changes help.",
  "wellbeing-act": "You've been feeling low for much of the last two weeks. Please talk to a doctor.",
  "alcohol-check": "Your drinking is above safer limits. Cutting down helps, from the very next night.",
  "smoking-act": "You smoke. Quitting is the biggest thing you can do for your health, and help is here.",
  "activity-check": "You're moving less than your body needs. Short walks add up.",
  "rest-below": "The rest are in your results below.",

  "support": "If things feel heavy right now, please reach out. Support is on this page.",

  "due-one": "You have one check-up due.",
  "due-many-a": "You have",
  "due-many-b": "check-ups due.",
  "due-urgent": "One of them needs attention soon.",
  "due-none": "You're up to date with your check-ups. Well done.",

  plan: "Next, your plan turns this into small, real steps, built around the things you keep.",
  outro: "With Poveon, you see it before it hurts.",
} as const;

export type SummaryKey = keyof typeof SUMMARY_LINES;

/** Numbers are recorded once each (1 to 110) and reused for heart ages and counts. */
export const NUMBER_MIN = 1, NUMBER_MAX = 110;
export const numberKey = (n: number) => `n-${n}`;

/** Every recorded summary clip: its key and the words it says. */
export function allSummaryClips(): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = Object.entries(SUMMARY_LINES).map(([key, text]) => ({ key, text }));
  for (let n = NUMBER_MIN; n <= NUMBER_MAX; n++) out.push({ key: numberKey(n), text: String(n) });
  return out;
}

/**
 * How a sentence should be read aloud. Only the voice recording uses this; captions keep
 * the written words. Fixes things a voice would misread, like "140/90" or "HbA1c".
 */
export function forSpeech(s: string): string {
  return s
    .replace(/(\d+)\s*\/\s*(\d+)/g, "$1 over $2")
    .replace(/(\d+(?:\.\d+)?)\s*%/g, "$1 percent")
    .replace(/\bHbA1c\b/g, "H B A 1 C")
    .replace(/\bBMI\b/g, "B M I")
    .replace(/\beGFR\b/g, "E G F R")
    .replace(/\bPSA\b/g, "P S A")
    .replace(/\bHPV\b/g, "H P V")
    .replace(/\bHIV\b/g, "H I V")
    .replace(/\bWHO\b/g, "World Health Organization")
    .replace(/(\d+)\s?kg\b/g, "$1 kilograms")
    .replace(/(\d+)\s?cm\b/g, "$1 centimetres")
    .replace(/(\d+)\s?ml\b/g, "$1 millilitres")
    .replace(/(\d+)\s?g\b/g, "$1 grams")
    .replace(/(\d+)\s?mg\b/g, "$1 milligrams")
    .replace(/(\d+)\s?mins?\b/g, "$1 minutes")
    .replace(/\s*[–—]\s*/g, ", ")
    .replace(/\s*\(\s*/g, ", ").replace(/\s*\)\s*/g, ", ")
    .replace(/,\s*([.,])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}
