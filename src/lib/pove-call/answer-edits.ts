import { isValidAnswer, QUESTION_BY_ID, visibleQuestions, type AnswerValue, type Answers, type Question } from "@/lib/questions";
import { answerText } from "@/lib/chat-thread";

/**
 * Changing health check answers from a call (pure, so it can be tested). Dr. Pove gets a short list
 * of the questions with the allowed answers; what he sends back is checked against that list, and
 * anything that doesn't fit is dropped. Date of birth is never changed this way.
 */

/** The questions as a compact list for the summary step. */
export function questionCatalog(a: Answers): string {
  return visibleQuestions(a).filter((q) => q.kind !== "dob").map((q) => {
    const now = answerText(q, a[q.id]) || "not answered";
    const allowed = q.kind === "choice" ? `one of: ${q.options.map((o) => `${o.value} (${o.label})`).join(", ")}`
      : q.kind === "multi" ? `comma list of: ${q.options.map((o) => `${o.value} (${o.label})`).join(", ")}`
      : q.kind === "number" ? `a number in ${q.unit || "units"} from ${q.min} to ${q.max}${q.skipLabel ? ', or "unknown"' : ""}`
      : 'blood pressure as "top/bottom", for example "130/85"';
    return `${q.id} | ${q.title} | now: ${now} | answer: ${allowed}`;
  }).join("\n");
}

/** Read one answer as Dr. Pove wrote it. Null if it doesn't fit the question. */
export function parseAnswer(q: Question, raw: string): AnswerValue | null {
  const s = raw.trim();
  let v: unknown = null;
  switch (q.kind) {
    case "choice": v = q.options.find((o) => o.value === s || o.label.toLowerCase() === s.toLowerCase())?.value ?? null; break;
    case "multi": {
      const picks = s.split(",").map((x) => x.trim()).filter(Boolean).map((x) => q.options.find((o) => o.value === x || o.label.toLowerCase() === x.toLowerCase())?.value);
      v = picks.every(Boolean) ? [...new Set(picks as string[])] : null;
      if (Array.isArray(v) && q.noneValue && v.includes(q.noneValue) && v.length > 1) v = null;
      break;
    }
    case "number": v = s.toLowerCase() === "unknown" ? "unknown" : Number(s.replace(/[^\d.]/g, "")) || null; break;
    case "bp": { const m = s.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/); v = m ? { sbp: Number(m[1]), dbp: Number(m[2]) } : null; break; }
    case "dob": return null;
  }
  return v !== null && isValidAnswer(q, v) ? (v as AnswerValue) : null;
}

/** Apply the changes. Returns the new answers and the plain-words list of what changed. */
export function applyEdits(a: Answers, edits: { question_id: string; answer: string }[]): { answers: Answers; changed: string[] } {
  const out: Answers = { ...a };
  const changed: string[] = [];
  for (const e of edits.slice(0, 15)) {
    const q = QUESTION_BY_ID[e.question_id];
    if (!q || q.kind === "dob") continue;
    const v = parseAnswer(q, e.answer);
    if (v === null || JSON.stringify(v) === JSON.stringify(out[q.id])) continue;
    out[q.id] = v;
    changed.push(`${q.title} now "${answerText(q, v)}"`);
  }
  return { answers: out, changed };
}
