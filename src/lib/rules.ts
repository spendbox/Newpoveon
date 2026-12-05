/**
 * "Your plan, your rules": what someone is keeping, and who or what they're doing it for.
 *
 * Idea (motivational interviewing and harm reduction): people stick with change when it respects
 * what they enjoy. So we never ask someone to give up what they've told us they're keeping.
 * Cards that ask them to quit or cut out that thing are left out. Cards that help them enjoy it
 * more safely (suya without the extra oil, water between drinks) stay. Facts and check-ups always stay.
 */
import type { Card, Flag, Topic } from "@/lib/cards/types";
import type { IconName } from "@/components/icons";

/** What they want to work on. Their daily cards come from these topics first. */
export const GOALS = {
  move: { label: "Move more", icon: "run", topics: ["move"], flags: ["inactive"] },
  sleep: { label: "Sleep better", icon: "moon", topics: ["sleep"], flags: ["sleep", "snore"] },
  eat: { label: "Eat better", icon: "veg", topics: ["eat", "sugar"], flags: ["lowVeg", "sugar", "diabetes"] },
  weight: { label: "Lose weight", icon: "scale", topics: ["weight", "eat"], flags: ["weight"] },
  bp: { label: "Lower my blood pressure", icon: "heart", topics: ["bp", "heart"], flags: ["bp", "heart", "kidney"] },
  calm: { label: "Feel calmer and happier", icon: "mind", topics: ["mind"], flags: ["mood", "worry", "lowWellbeing"] },
  drink: { label: "Drink a bit less", icon: "glass", topics: ["alcohol"], flags: ["alcohol"] },
  smoke: { label: "Smoke less", icon: "smoke", topics: ["smoke"], flags: ["smoke"] },
} as const satisfies Record<string, { label: string; icon: IconName; topics: Topic[]; flags: Flag[] }>;
export type GoalKey = keyof typeof GOALS;
export const GOAL_ORDER = Object.keys(GOALS) as GoalKey[];
export const MAX_GOALS = 3;

/** Goals that match what their check found, most important first. */
export function suggestGoals(flags: Set<Flag>): GoalKey[] {
  const order: GoalKey[] = ["bp", "smoke", "drink", "weight", "eat", "move", "sleep", "calm"];
  return order.filter((g) => GOALS[g].flags.some((f) => flags.has(f as Flag))).slice(0, MAX_GOALS);
}

/** The card topics their goals cover. */
export const goalTopics = (goals: GoalKey[] | undefined | null): Topic[] => [...new Set((goals ?? []).flatMap((g) => GOALS[g]?.topics ?? []))];

export type Keep =
  | "sweet-drinks" | "sugar-tea" | "fried" | "portions" | "snacks" | "cubes"
  | "drinks" | "late-nights" | "late-meals" | "phone" | "smoking";

/** label: what they tap. hides: card ids that ask them to give that thing up. */
export const KEEPS: Record<Keep, { label: string; hides: string[] }> = {
  "sweet-drinks": { label: "Soft drinks and malt", hides: ["eat-2", "eat-33", "sugar-9", "eat-54"] },
  "sugar-tea": { label: "Sugar in my tea or pap", hides: ["eat-14", "eat-40", "sugar-27"] },
  fried: { label: "Fried food: dodo, yam chips, fried fish", hides: ["eat-6", "eat-10", "eat-22", "eat-48", "eat-57", "eat-60", "weight-9"] },
  portions: { label: "My rice, bread and swallow", hides: ["eat-5", "eat-12", "eat-16", "eat-20", "eat-43", "eat-44", "sugar-5", "sugar-22", "weight-11", "weight-14", "weight-21"] },
  snacks: { label: "Snacks: chin chin, biscuits, meat pie", hides: ["eat-8", "eat-18", "eat-28", "eat-31", "weight-15", "sugar-25"] },
  cubes: { label: "Seasoning cubes", hides: ["eat-3", "eat-53", "bp-8", "bp-13"] },
  drinks: { label: "Drinks with friends", hides: ["alcohol-2", "alcohol-5", "alcohol-13", "alcohol-17"] },
  "late-nights": { label: "Late nights out", hides: ["sleep-1", "sleep-19", "sleep-31", "sleep-34", "mind-39"] },
  "late-meals": { label: "Late dinners", hides: ["weight-8", "sleep-13"] },
  phone: { label: "My phone in bed", hides: ["sleep-2", "sleep-8", "sleep-32", "mind-19"] },
  smoking: { label: "Smoking: I'm not ready to quit", hides: ["smoke-2", "smoke-12", "smoke-14", "smoke-20"] },
};
export const KEEP_ORDER = Object.keys(KEEPS) as Keep[];

/** The reason they're doing this. Shown back to them, never shared. */
export const WHYS = {
  family: "Be there for my family",
  grandkids: "Meet my grandchildren",
  energy: "Have more energy every day",
  work: "Keep building my work or business",
  looks: "Look and feel good",
  enjoy: "Keep enjoying life: food, travel, parties",
  money: "Stay out of hospital and save my money",
} as const;
export type WhyKey = keyof typeof WHYS;

export interface Prefs { goals: GoalKey[]; keep: Keep[]; why: WhyKey | "own" | null; whyText: string | null }
export const NO_PREFS: Prefs = { goals: [], keep: [], why: null, whyText: null };

/** Whether they've been through "your plan, your rules" yet. */
export const hasPrefs = (p: Prefs | null | undefined): p is Prefs => !!p && (p.why !== null || p.keep.length > 0 || p.goals.length > 0);

/** Their reason in words, or null. */
export function whyLabel(p: Prefs | null | undefined): string | null {
  if (!p?.why) return null;
  if (p.why === "own") return p.whyText || null;
  return WHYS[p.why] ?? null;
}

/** Rebuilds prefs from known choices only. Returns null if the shape is wrong. */
export function cleanPrefs(input: unknown): Prefs | null {
  if (!input || typeof input !== "object") return null;
  const { keep, why, whyText, goals = [] } = input as Record<string, unknown>;
  if (!Array.isArray(keep) || keep.length > KEEP_ORDER.length) return null;
  if (!Array.isArray(goals) || goals.length > GOAL_ORDER.length) return null;
  const k = KEEP_ORDER.filter((x) => keep.includes(x));
  const g = (goals as unknown[]).filter((x, i, all): x is GoalKey => typeof x === "string" && x in GOALS && all.indexOf(x) === i);
  if (g.length > MAX_GOALS) return null;
  const text = typeof whyText === "string" ? whyText.replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) : "";
  let w: Prefs["why"] = null;
  if (why === "own") w = text ? "own" : null;
  else if (typeof why === "string" && why in WHYS) w = why as WhyKey;
  else if (why != null) return null;
  return { goals: g, keep: k, why: w, whyText: w === "own" ? text : null };
}

/** The card library with anything that asks them to give up what they're keeping taken out. */
export function respectKeeps(library: Card[], keep: Keep[] | undefined | null): Card[] {
  if (!keep?.length) return library;
  const hidden = new Set(keep.flatMap((k) => KEEPS[k]?.hides ?? []));
  return library.filter((c) => !hidden.has(c.id));
}
