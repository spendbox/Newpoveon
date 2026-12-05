/**
 * Daily cards: short, practical steps picked for each person from a fixed, reviewed library.
 * Nothing is written by AI. The library is plain data; `pick.ts` chooses from it using the
 * person's own check (answers and results), so the same person on the same day always sees the same cards.
 */

/** What the person's check says about them. A card is "for you" when one of its flags matches. */
export type Flag =
  | "bp" | "bpUnknown" | "sugar" | "diabetes" | "weight" | "heart" | "kidney"
  | "sleep" | "snore" | "mood" | "worry" | "lowWellbeing" | "alcohol" | "drinks"
  | "smoke" | "inactive" | "lowVeg";

/**
 * habit: a new habit to build over the coming weeks.
 * swap: one food or drink swap.
 * win: a quick thing to do today, in a few minutes.
 * fact: a short "did you know" that explains why something matters.
 * challenge: a 7-day challenge.
 * check: a test or check-up worth arranging.
 */
export type Kind = "habit" | "swap" | "win" | "fact" | "challenge" | "check";

export type Topic =
  | "move" | "eat" | "weight" | "bp" | "sugar" | "heart" | "sleep" | "mind"
  | "smoke" | "alcohol" | "kidney" | "checks" | "daily";

export interface Card {
  /** Stable id, e.g. "bp-3". Never reuse or renumber: people share links to cards. */
  id: string;
  kind: Kind;
  topic: Topic;
  /** The step itself, short enough for a big headline. */
  title: string;
  /** How to do it, in one or two sentences. */
  body: string;
  /** Why it works, in general terms. Safe to share: never mentions anyone's results. */
  why: string;
  /** Flags that make this card personal. */
  need: Flag[];
  /** Can people without any matching flag see it too? */
  forAll: boolean;
  sex?: "male" | "female";
  minAge?: number;
}

/** What one person's check tells us, worked out once from their answers and results. */
export interface Profile { flags: Set<Flag>; sex: "male" | "female" | null; age: number | null }

export const KIND_LABEL: Record<Kind, string> = {
  habit: "New habit", swap: "Food swap", win: "Quick win", fact: "Did you know?", challenge: "7-day challenge", check: "Check-up",
};

export const TOPIC_LABEL: Record<Topic, string> = {
  move: "Moving", eat: "Eating", weight: "Weight", bp: "Blood pressure", sugar: "Blood sugar", heart: "Heart",
  sleep: "Sleep", mind: "Mind", smoke: "Tobacco", alcohol: "Alcohol", kidney: "Kidneys", checks: "Check-ups", daily: "Everyday health",
};

/**
 * What you get back soon, in ways you can feel. People act on near rewards far more than on
 * "less disease in 20 years", so every card says what's in it for them now. General and safe to show.
 */
export const TOPIC_PAYOFF: Record<Topic, string> = {
  move: "More energy and better sleep, often within 2 weeks.",
  eat: "Steadier energy after meals and fewer slumps, within days.",
  weight: "Clothes fitting better and easier stairs, within a few weeks.",
  bp: "Less salt can lower blood pressure within 2 to 4 weeks.",
  sugar: "Fewer afternoon crashes and less thirst, often within a week.",
  heart: "More breath on the stairs and a stronger heart, within weeks.",
  sleep: "Sharper mornings and a better mood, within a week.",
  mind: "A calmer head, often from the first few days.",
  smoke: "Easier breathing and more money in your pocket, as soon as you cut down.",
  alcohol: "Better sleep and clearer mornings, from the very next night.",
  kidney: "Fewer headaches and less puffiness, within days.",
  checks: "Peace of mind, and catching things early while they're easy to fix.",
  daily: "Fewer trips to the clinic, more time for your life.",
};

/** The private "why this is for you" line. Shown only to the person, never in anything shared. */
export const FLAG_WHY: Record<Flag, string> = {
  bp: "Your check showed your blood pressure needs attention.",
  bpUnknown: "You don't know your blood pressure numbers yet.",
  sugar: "Your check showed a raised chance of type 2 diabetes.",
  diabetes: "You told us you have diabetes.",
  weight: "Your check showed your weight is above the healthy range.",
  heart: "Your heart risk came out higher than we'd like.",
  kidney: "Your check showed your kidneys are worth looking after.",
  sleep: "You're not getting the sleep your body needs.",
  snore: "You told us you snore loudly.",
  mood: "You've had some low days lately.",
  worry: "Worry has been getting to you lately.",
  lowWellbeing: "Your wellbeing has room to grow.",
  alcohol: "Your drinking came out higher than is safe.",
  drinks: "You told us you drink alcohol.",
  smoke: "You told us you smoke or use tobacco.",
  inactive: "You're moving less than the 150 minutes a week your body needs.",
  lowVeg: "You don't eat vegetables or fruit every day.",
};

/** Which flag matters most when a card matches several. Earlier = more important. */
export const FLAG_ORDER: Flag[] = [
  "diabetes", "bp", "heart", "smoke", "alcohol", "sugar", "kidney", "weight", "snore", "mood", "worry",
  "sleep", "inactive", "lowVeg", "lowWellbeing", "bpUnknown", "drinks",
];
