/**
 * Health personalities: a fun, shareable result worked out from everyday habits (activity, sleep,
 * food, how people have been feeling). It never uses or reveals any health risk, score or number,
 * so everyone gets a card they're happy to post. The real results stay private in the dashboard.
 */
import type { Answers } from "./questions";

export type PersonalityId = "lion" | "hustler" | "eagle" | "baobab" | "owl" | "jollof" | "tortoise" | "spirit";

export type Personality = {
  id: PersonalityId;
  name: string; // "The Lagos Hustler"
  tagline: string;
  traits: [string, string, string];
  power: string;
  weather: string;
  /** Card colours, for the page around the image. */
  bg: string;
  ink: string;
};

export const PERSONALITIES: Record<PersonalityId, Personality> = {
  hustler: { id: "hustler", name: "The Lagos Hustler", tagline: "Big energy, big dreams. Sleep is for later.", traits: ["Runs on purpose", "Always on the move", "The friend with the plan"], power: "Energy that never runs out", weather: "Body weather: sunny, with a 60% chance of jollof.", bg: "#FFD166", ink: "#10221D" },
  baobab: { id: "baobab", name: "The Baobab", tagline: "Rooted, steady, built to last.", traits: ["Calm in any storm", "Good habits, every day", "Everyone's safe place"], power: "Consistency that grows into strength", weather: "Body weather: clear skies and deep roots.", bg: "#136F58", ink: "#FFFFFF" },
  owl: { id: "owl", name: "The Night Owl", tagline: "The city sleeps. Your ideas don't.", traits: ["Creative after dark", "Deep thinker", "Best ideas at midnight"], power: "Ideas that shine when others sleep", weather: "Body weather: starry, with bright ideas after 10pm.", bg: "#1D2A4D", ink: "#FFFFFF" },
  eagle: { id: "eagle", name: "The Eagle", tagline: "Up before the sun, already winning.", traits: ["Early riser", "Sharp focus", "Always a step ahead"], power: "Mornings that set the pace", weather: "Body weather: bright and early, clear all day.", bg: "#FF8A5B", ink: "#10221D" },
  tortoise: { id: "tortoise", name: "The Tortoise", tagline: "Slow and steady wins the race.", traits: ["Calm and unbothered", "Sleeps like a champion", "Never in a rush"], power: "Peace that keeps you going", weather: "Body weather: calm, with long sunny spells of rest.", bg: "#8FD3BF", ink: "#0E2A24" },
  jollof: { id: "jollof", name: "Jollof Royalty", tagline: "Good food, good people, good life.", traits: ["Life of the party", "Feeds everyone", "Joy is the main dish"], power: "Bringing people together", weather: "Body weather: warm, with a 100% chance of party jollof.", bg: "#D9452B", ink: "#FFFFFF" },
  lion: { id: "lion", name: "The Lion", tagline: "Born to lead the pack.", traits: ["Strong routine", "Leads by example", "Never skips a workout"], power: "Strength others can follow", weather: "Body weather: hot, with strong winds of motivation.", bg: "#7A3E12", ink: "#FFFFFF" },
  spirit: { id: "spirit", name: "The Free Spirit", tagline: "Flexible, curious, always flowing.", traits: ["Goes with the flow", "Loves new things", "Every day is different"], power: "Joy in every new day", weather: "Body weather: breezy, with sudden adventures likely.", bg: "#EFEDFE", ink: "#1D2A4D" },
};

export const PERSONALITY_IDS = Object.keys(PERSONALITIES) as PersonalityId[];
export const isPersonalityId = (s: string): s is PersonalityId => s in PERSONALITIES;

const n = (v: unknown) => (typeof v === "string" && /^\d$/.test(v) ? Number(v) : null);

/**
 * Which personality fits, from lifestyle answers only. Rules run in order and the first match wins;
 * everyone lands somewhere, and every personality is a flattering one.
 */
export function personalityFor(a: Answers): PersonalityId {
  const act = a.active_days; // "0-1" | "2-4" | "5+"
  const sleep = a.sleep_hours; // "lt6" | "6-7" | "7-9" | "gt9"
  const veg = a.veg_daily; // "yes" | "no"
  const cheer = (n(a.who1) ?? 0) + (n(a.who5) ?? 0); // cheerful + interested, 0 to 10
  const calm = n(a.who2) ?? 0;
  const restful = sleep === "7-9" || sleep === "gt9";

  if (act === "5+" && sleep === "7-9") return "lion";
  if ((act === "5+" || act === "2-4") && sleep === "lt6") return "hustler";
  if (act === "5+") return "eagle";
  if (veg === "yes" && restful && act === "2-4") return "baobab";
  if (sleep === "lt6" || (sleep === "6-7" && act === "0-1")) return "owl";
  if (cheer >= 7) return "jollof";
  if (restful && calm >= 3) return "tortoise";
  if (act === "2-4" && veg === "yes") return "baobab";
  return "spirit";
}

/** The card image, and a small one for the dashboard. */
export const cardImage = (id: PersonalityId, small = false) => `/personality/${id}${small ? "-sm" : ""}.png`;

/** The message that goes with the card when it's shared. */
export function shareText(id: PersonalityId, siteUrl: string) {
  return `I'm ${PERSONALITIES[id].name}! What's your health personality? Find out on Poveon: ${siteUrl}/personality/${id}?utm_source=personality`;
}
