/**
 * What Pove says aloud in the health check. Recordings are made once (scripts/voice/questions.py)
 * and saved in public/voice/questions/. The text that was recorded is kept in question-voice.json;
 * if a question's words change, its recording no longer matches and that question is silent until
 * it is recorded again. Nothing breaks.
 */
import type { Question } from "@/lib/questions";

/** Said on the full-screen welcome, before anyone has chosen audio. */
export const WELCOME = "Hi, I'm Pove. I'll guide you through your health check. I can read each question out loud, like a quick phone call. Would you like to continue with audio?";
/** Said when the chat opens, leading into the first question. */
export const HELLO = "Lovely. There are no wrong answers, and you can stop and come back whenever you like. First, what should I call you?";

/** Short, neutral touches between questions. They suit any answer, so they work on sensitive topics too. */
export const ACKS = ["Okay, thank you.", "Alright, noted.", "Thanks for telling me.", "Got it, thanks."];
export const MILESTONES = {
  halfway: "You're about halfway through this section.",
  nearly: "Nearly there. Just a couple more.",
  last: "Last one in this section.",
  done: "That's this section done. Well done.",
};

/** Every line that is not a question: recorded with the questions. */
export const EXTRA_LINES: { key: string; text: string }[] = [
  { key: "welcome", text: WELCOME },
  { key: "hello", text: HELLO },
  ...ACKS.map((text, i) => ({ key: `ack-${i}`, text })),
  ...Object.entries(MILESTONES).map(([k, text]) => ({ key: `m-${k}`, text })),
];

/** The touch to play before the next question: a progress note at the key moments, otherwise now and then a short thank-you. */
export function touchBefore(answered: number, total: number): { key: string; text: string } | null {
  if (answered === 0 || total < 5) return null;
  const left = total - answered;
  if (left === 1) return { key: "m-last", text: MILESTONES.last };
  if (left === 2 && total >= 6) return { key: "m-nearly", text: MILESTONES.nearly };
  if (answered === Math.floor(total / 2)) return { key: "m-halfway", text: MILESTONES.halfway };
  if (answered % 3 === 0) { const i = (answered / 3) % ACKS.length; return { key: `ack-${i}`, text: ACKS[i] }; }
  return null;
}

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
