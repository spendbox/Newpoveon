import "server-only";
import type { Results } from "@/lib/scoring/results";
import { visibleQuestions, type Answers, type Topic } from "@/lib/questions";
import { answerText } from "@/lib/chat-thread";
import { supabaseAdmin } from "@/lib/supabase/server";
import { SEE_DOCTOR, type Summary } from "./util";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

/** Turn saved results into plain lines Dr Pove can read. Exported for tests. */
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
 * The person's own answers from the health check, in plain words and grouped by topic, so Dr Pove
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

function callLine(c: { created_at: string; summary: Summary | null; see_doctor: string | null }): string | null {
  const s = c.summary;
  if (!s?.headline) return null;
  const may = s.may_be?.length ? ` May fit: ${s.may_be.slice(0, 3).join("; ")}.` : "";
  const doc = c.see_doctor && c.see_doctor in SEE_DOCTOR ? ` Advice: ${SEE_DOCTOR[c.see_doctor as keyof typeof SEE_DOCTOR]}.` : "";
  return `${day.format(new Date(c.created_at))}: ${s.headline}.${may}${doc}`;
}

/**
 * What Dr Pove knows about the patient before the call: their name, their latest health check, and
 * what they talked about on earlier calls. The same text all call long, so the AI can reuse it (cached).
 */
export async function patientContext(userId: string, callId: string): Promise<string> {
  const sb = supabaseAdmin();
  const [profile, check, calls] = await Promise.all([
    sb.from("profiles").select("full_name").eq("id", userId).maybeSingle().then((r) => r.data, () => null),
    sb.from("screenings").select("created_at, results, answers").eq("user_id", userId).eq("paid", true).order("created_at", { ascending: false }).limit(1).maybeSingle().then((r) => r.data, () => null),
    sb.from("dr_pove_calls").select("created_at, summary, see_doctor").eq("user_id", userId).eq("status", "ended").neq("id", callId).order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? [], () => []),
  ]);
  const parts: string[] = ["WHAT YOU KNOW ABOUT THIS PATIENT (from their Poveon account; they agreed to share it with you)"];
  const name = String(profile?.full_name ?? "").trim().split(/\s+/)[0];
  parts.push(name ? `First name: ${name}. Use it now and then; don't ask for it.` : "Name: not known. Ask for their first name early on.");
  const r = check?.results as Results | null | undefined;
  if (r?.cards?.length) parts.push(`\nTheir latest Poveon health check (${day.format(new Date(check!.created_at))}). These are screening estimates from their own answers, not a diagnosis:\n- ${resultsLines(r).join("\n- ")}`);
  const said = check?.answers ? answersLines(check.answers as Answers) : [];
  if (r?.cards?.length && said.length) parts.push(`\nWhat they answered in that health check (question, then their answer in quotes):\n- ${said.join("\n- ")}`);
  else parts.push("\nThey haven't done a Poveon health check yet. If it fits, suggest the free health check in the app.");
  const past = (calls as { created_at: string; summary: Summary | null; see_doctor: string | null }[]).map(callLine).filter(Boolean);
  if (past.length) parts.push(`\nTheir earlier calls with you (newest first):\n- ${past.join("\n- ")}`);
  parts.push(`
HOW TO USE THIS
- Link things together. If their complaint could connect to something in the health check or an earlier call (for example headaches with high blood pressure, tiredness with possible diabetes, poor sleep with low mood), say so plainly and ask about it.
- If they want to talk about their health check, explain each result in plain words, which matter most for them, what they can do this week, and which need a doctor or a test.
- NEVER ask a question their health check already answered (for example how many hours they sleep, whether they snore, smoke or drink, their blood pressure, or how often they have felt down). Instead, say back what they told you and ask if it is still true, in one short question. For example: "Your check says you sleep 5 to 6 hours, snore loudly and feel tired in the day. Is that still the case?" If they say yes, build on it. If something changed, ask only about what changed.
- Only ask what the health check did not cover, such as when it started, how bad it is, or new symptoms.
- If the check is more than 3 months old, mention its date when you confirm, since things may have changed.
- If something earlier needed a doctor, ask kindly whether they went.
- Only mention what is relevant to what they are asking. Never read the whole list out.
- Never treat a screening estimate as a diagnosis, and never say a result is fine if their symptoms say otherwise.`);
  return parts.join("\n");
}
