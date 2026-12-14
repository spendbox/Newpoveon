/**
 * The "Staying strong and steady" check as a chat with Pove (frailty, falls, medicines, eyes and ears).
 * Same questions and scoring as elder.ts; this only turns them into chat questions and back.
 *
 * Two wordings: "together" speaks to the older person ("you"), so Pove can read it to them aloud
 * (the recordings are made once, with these exact words). "proxy" is for a relative answering for
 * them, by name, with no audio.
 */
import type { Answers, Option, Question } from "@/lib/questions";
import { FATIGUE_OPTIONS, ILLNESSES, MEDS_OPTIONS, STEADI } from "./elder";
import type { EntryMode } from "./members";

export interface ElderChatKnown { mode?: EntryMode; weight?: number; illnesses?: string[] }

const yn: Option[] = [{ value: "yes", label: "Yes", icon: "thumbUp" }, { value: "no", label: "No", icon: "thumbDown" }];
const opt = (o: readonly { value: string; label: string }[]): Option[] => o.map((x) => ({ value: x.value, label: x.label }));

/** The question list for this person. Ids start with "el-" so they never clash with the health check. */
export function elderQuestions(mode: EntryMode, name = "them", known: ElderChatKnown = {}): Question[] {
  const you = mode !== "proxy";
  const n = name;
  const t = (a: string, b: string) => (you ? a : b);
  const qs: Question[] = [
    { id: "el-fatigue", kind: "choice", topic: "Your body", illustration: "scale", layout: "rows", options: opt(FATIGUE_OPTIONS),
      title: t("In the past 4 weeks, how much of the time did you feel tired?", `In the past 4 weeks, how much of the time did ${n} feel tired?`) },
    { id: "el-stairs", kind: "choice", topic: "Your body", illustration: "scale", options: yn,
      title: t("By yourself and without aids, do you have any difficulty walking up 10 steps without resting?", `By themself and without aids, does ${n} have any difficulty walking up 10 steps without resting?`) },
    { id: "el-walk", kind: "choice", topic: "Your body", illustration: "scale", options: yn,
      title: t("By yourself and without aids, do you have any difficulty walking several hundred metres?", `By themself and without aids, does ${n} have any difficulty walking several hundred metres?`),
      help: "About the length of three football pitches." },
    { id: "el-ill", kind: "multi", topic: "Your body", illustration: "doctor", noneValue: "none",
      options: [...ILLNESSES.map(([value, label]) => ({ value, label })), { value: "none", label: "None of these" }],
      title: t("Has a doctor ever told you that you have any of these?", `Has a doctor ever told ${n} they have any of these?`),
      help: "Tick all that apply." },
  ];
  if (!known.weight) qs.push({ id: "el-wnow", kind: "number", topic: "Your body", illustration: "scale", unit: "kg", min: 25, max: 250, placeholder: "e.g. 68", skipLabel: "I don't know",
    title: t("What do you weigh now?", `What does ${n} weigh now?`) });
  qs.push({ id: "el-wago", kind: "number", topic: "Your body", illustration: "scale", unit: "kg", min: 25, max: 250, placeholder: "e.g. 72", skipLabel: "I don't know",
    title: t("About what did you weigh a year ago?", `About what did ${n} weigh a year ago?`) });
  for (const [id, text] of STEADI) {
    qs.push({ id: `el-${id}`, kind: "choice", topic: "Moving", illustration: "checklist", options: yn, title: text,
      help: t("Is this true for you?", `Answer as ${n} would. Is it true?`) });
  }
  qs.push(
    { id: "el-meds", kind: "choice", topic: "Check-ups", illustration: "doctor", layout: "rows", options: opt(MEDS_OPTIONS),
      title: t("How many different medicines do you take regularly?", `How many different medicines does ${n} take regularly?`), help: "Count tablets, injections, inhalers and herbal medicines." },
    { id: "el-see", kind: "choice", topic: "Check-ups", illustration: "doctor", options: yn,
      title: t("Do you have trouble seeing, even with glasses?", `Does ${n} have trouble seeing, even with glasses?`) },
    { id: "el-hear", kind: "choice", topic: "Check-ups", illustration: "doctor", options: yn,
      title: t("Do you have trouble hearing, like asking people to repeat things or turning the TV up loud?", `Does ${n} have trouble hearing, like asking people to repeat things or turning the TV up loud?`) },
  );
  return qs;
}

/** What is already known from the health check, as chat answers (so nothing is asked twice). */
export function elderPrefill(known: ElderChatKnown): Answers {
  const a: Answers = {};
  if (known.weight) a["el-wnow"] = known.weight;
  if (known.illnesses?.length) a["el-ill"] = known.illnesses;
  return a;
}

const num = (v: unknown) => (typeof v === "number" ? v : undefined);

/** The chat's answers as the input elder.ts expects (it checks and scores them again on the server). */
export function elderFromAnswers(a: Answers) {
  const ill = Array.isArray(a["el-ill"]) ? (a["el-ill"] as string[]).filter((x) => x !== "none") : [];
  return {
    fatigue: a["el-fatigue"], stairs: a["el-stairs"] === "yes", walk: a["el-walk"] === "yes", illnesses: ill,
    weightNow: num(a["el-wnow"]), weightYearAgo: num(a["el-wago"]),
    steadi: Object.fromEntries(STEADI.map(([id]) => [id, a[`el-${id}`] === "yes"])),
    meds: a["el-meds"], seeing: a["el-see"] === "yes", hearing: a["el-hear"] === "yes",
  };
}
