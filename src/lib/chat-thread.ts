/**
 * The chat version of the check, worked out from the saved answers and nothing else.
 *
 * Why this way: the conversation on screen is never stored on its own. It is rebuilt from the
 * answers every time, so what people see in the chat and what is saved can never disagree. Change
 * an earlier answer and the chat redraws itself; a question that no longer applies drops out.
 */
import type { AnswerValue, Answers, BpValue, MultiQuestion, NumberQuestion, Question } from "./questions";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const isAnswered = (v: AnswerValue | undefined) => v !== undefined && !(Array.isArray(v) && v.length === 0);

/**
 * The chat for one section: the questions already answered, in order, then the one being asked.
 * It stops at the first question without an answer, so answers further on stay hidden until the
 * conversation reaches them.
 */
export function chatThread(questions: Question[], answers: Answers): { past: Question[]; current: Question | null } {
  const past: Question[] = [];
  for (const q of questions) {
    if (!isAnswered(answers[q.id])) return { past, current: q };
    past.push(q);
  }
  return { past, current: null };
}

/** The words shown in the person's own chat bubble for an answer. */
export function answerText(q: Question, v: AnswerValue | undefined): string {
  if (!isAnswered(v)) return "";
  switch (q.kind) {
    case "choice": return q.options.find((o) => o.value === v)?.label ?? String(v);
    case "multi": return (v as string[]).map((x) => q.options.find((o) => o.value === x)?.label ?? x).join(", ");
    case "number": return v === "unknown" ? (q.skipLabel ?? "I don't know") : `${v} ${q.unit}`;
    case "bp": { const b = v as BpValue; return `${b.sbp}/${b.dbp} mmHg`; }
    case "dob": {
      const [y, m, d] = String(v).split("-");
      return `${Number(d)} ${MONTHS[Number(m) - 1] ?? ""} ${y}`;
    }
  }
}

/**
 * The short line printed above a question (for example "Over the last 2 weeks…"). Shown when it
 * changes, so a run of questions with the same lead-in shows it once, as on the paper version.
 */
export function stemFor(q: Question, prev: Question | undefined): string | null {
  if (!q.help) return null;
  if (q.topic !== "Mood" && q.topic !== "Worry" && q.topic !== "Wellbeing") return null;
  return prev?.help === q.help ? null : q.help;
}

/** Help text that goes under the question itself (anything that isn't a shared lead-in). */
export function helpFor(q: Question): string | null {
  if (!q.help) return null;
  return q.topic === "Mood" || q.topic === "Worry" || q.topic === "Wellbeing" ? null : q.help;
}

/** Tick or untick an option on a "tick all that apply" question. "None of these" clears the rest. */
export function toggleMulti(q: MultiQuestion, cur: string[], value: string): string[] {
  const on = cur.includes(value);
  if (value === q.noneValue) return on ? [] : [value];
  return on ? cur.filter((x) => x !== value) : [...cur.filter((x) => x !== q.noneValue), value];
}

/** A typed number, checked against the question's limits: the number to save, or why it can't be saved. */
export function checkNumber(q: NumberQuestion, raw: string): { value?: number; problem?: string } {
  if (raw.trim() === "") return {};
  const n = Number(raw);
  if (!Number.isFinite(n) || n < q.min || n > q.max) return { problem: `Please enter a number between ${q.min} and ${q.max}.` };
  return { value: Math.round(n * 10) / 10 };
}

/** Height typed in feet and inches, as centimetres, if it fits the question's limits. */
export function feetToCm(q: NumberQuestion, ft: string, inch: string): number | undefined {
  if (ft === "") return undefined;
  const cm = Math.round((Number(ft) * 12 + Number(inch || 0)) * 2.54);
  return cm >= q.min && cm <= q.max ? cm : undefined;
}

/** A blood pressure reading, if both numbers are sensible (top 70–260, bottom 40–160, top above bottom). */
export function checkBp(top: string, bottom: string): BpValue | undefined {
  const a = Number(top), b = Number(bottom);
  return top && bottom && a >= 70 && a <= 260 && b >= 40 && b <= 160 && a > b ? { sbp: a, dbp: b } : undefined;
}
