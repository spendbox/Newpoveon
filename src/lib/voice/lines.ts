/**
 * What Pove says aloud in the health check. Recordings are made once (scripts/voice/questions.py)
 * and saved in public/voice/questions/. The text that was recorded is kept in question-voice.json;
 * if a question's words change, its recording no longer matches and that question is silent until
 * it is recorded again. Nothing breaks.
 */
import type { Question } from "@/lib/questions";

export const VOICE_INTRO = "Hello, it's Pove. I'll read each question out to you. Take your time, and tap your answer whenever you're ready.";

/** Topics where the voice never starts by itself, in case someone is near. A button still plays it. */
export const PRIVATE_TOPICS = new Set(["Alcohol", "Mood", "Worry", "Cancer checks"]);
const LEAD_IN_TOPICS = new Set(["Mood", "Worry", "Wellbeing"]);

/** The question as spoken: its title, and its help line when that is short. */
export function spokenQuestion(q: Question): string {
  const help = q.help && !LEAD_IN_TOPICS.has(q.topic) && q.help.length <= 110 ? ` ${q.help}` : "";
  return `${q.title}${help}`.replace(/\s+/g, " ").trim();
}

/** The line that opens a run of questions ("Over the last 2 weeks…"). */
export const stemKey = (stem: string) => `s-${stem.split("").reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 7) >>> 0}`;

export function spokenStems(qs: Question[]): { key: string; text: string }[] {
  const seen = new Map<string, string>();
  for (const q of qs) if (q.help && LEAD_IN_TOPICS.has(q.topic)) seen.set(stemKey(q.help), q.help);
  return [...seen].map(([key, text]) => ({ key, text }));
}
