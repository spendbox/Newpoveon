/** Plain data: which tools and health-challenge plans help with each result id. */
export const RESULT_HELP: Record<string, { tools: string[]; plans: string[] }> = {
  wellbeing: { tools: ["calm-meter", "mood-steps"], plans: ["stress-and-anxiety", "low-mood"] },
  heart: { tools: ["heart-rewind", "bp-week"], plans: ["heart-disease"] },
  bp: { tools: ["bp-week", "heart-rewind", "family-watch"], plans: ["high-blood-pressure-new", "blood-pressure-wont-come-down"] },
  diabetes: { tools: ["lab-explainer"], plans: ["prediabetes", "type-2-diabetes"] },
  kidney: { tools: ["lab-explainer"], plans: ["kidney-problems"] },
  body: { tools: ["morning"], plans: ["overweight"] },
  sleep: { tools: ["sleep-reset", "calm-kit"], plans: ["cant-sleep"] },
  mood: { tools: ["mood-steps", "calm-kit"], plans: ["low-mood"] },
  anxiety: { tools: ["calm-meter", "calm-kit", "bench"], plans: ["stress-and-anxiety"] },
  alcohol: { tools: [], plans: ["alcohol-and-drugs"] },
  smoking: { tools: ["quit-coach"], plans: ["quit-smoking"] },
  activity: { tools: ["morning"], plans: ["back-pain", "joint-pain"] },
};

import { toolBySlug } from "./registry";

/** The first ready tool for a result (light: pulls in no health-challenge text). */
export function firstToolFor(resultId: string) {
  for (const s of RESULT_HELP[resultId]?.tools ?? []) {
    const t = toolBySlug(s);
    if (t && !t.comingSoon) return t;
  }
  return null;
}
