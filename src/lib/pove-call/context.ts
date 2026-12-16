import "server-only";
import type { Results } from "@/lib/scoring/results";
import { visibleQuestions, type Answers, type Topic } from "@/lib/questions";
import { answerText } from "@/lib/chat-thread";

/** Turn saved results into plain lines Dr. Pove can read. Exported for tests. */
export function resultsLines(r: Results): string[] {
  const out: string[] = [`Age ${r.age}, ${r.sex}.`];
  if (r.heart) {
    const h = r.heart.heartAge;
    const age = h.kind === "exact" ? `${h.value}` : h.kind === "below" ? `under ${h.value}` : `over ${h.value}`;
    out.push(`Heart: 10-year heart attack or stroke risk ${r.heart.riskPercent}% (${r.heart.band}); heart age ${age}${r.heart.earlyEstimate ? " (early estimate)" : ""}.`);
  }
  if (r.wellbeing) out.push(`Wellbeing (WHO-5): ${r.wellbeing.score} out of 100 (${r.wellbeing.band}).`);
  for (const c of r.cards) out.push(`${c.topic}: ${c.value}, ${c.status === "good" ? "looking good" : c.status === "act" ? "needs action" : "worth a closer look"}. ${c.summary}`);
  const due = r.reminders.filter((x) => !x.done).map((x) => x.title);
  if (due.length) out.push(`Screening that may be due: ${due.join("; ")}.`);
  if (r.selfHarmFlag) out.push("Their answers showed some thoughts of self-harm. Be gentle. If they raise it or seem low, ask kindly if they are safe, and give the emergency number 112 if they may be in danger.");
  return out;
}

/** Questions asked as "how often in the last 2 weeks", so their short titles need that said. */
const TWO_WEEKS: Topic[] = ["Wellbeing", "Mood", "Worry"];

/**
 * The person's own answers from the health check, in plain words and grouped by topic, so Dr. Pove
 * can confirm them instead of asking again. Date of birth is left out (the age is already given).
 * Exported for tests.
 */
export function answersLines(a: Answers): string[] {
  const byTopic = new Map<Topic, string[]>();
  for (const q of visibleQuestions(a)) {
    if (q.kind === "dob") continue;
    const said = answerText(q, a[q.id]);
    if (!said) continue;
    const title = TWO_WEEKS.includes(q.topic) ? `In the last 2 weeks, how often: ${q.title.replace(/[?.]$/, "")}?` : q.title;
    byTopic.set(q.topic, [...(byTopic.get(q.topic) ?? []), `${title} "${said}"`]);
  }
  return [...byTopic].map(([topic, qs]) => `${topic}: ${qs.join(" | ")}`);
}
