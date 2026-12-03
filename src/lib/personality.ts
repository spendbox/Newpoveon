/**
 * Health personalities: a fun, shareable result worked out from everyday habits. It never uses or
 * reveals any health risk, score or number, so everyone gets a card they're happy to post.
 *
 * 50 personalities = 10 characters (from how active they are and how they sleep) × 5 flavours (from
 * how they've been feeling and what they eat). For example "The Sunny Lion" or "The Green Night Owl".
 * The words and colours live in personality-data.json, which also makes the card images.
 */
import data from "./personality-data.json";
import type { Answers } from "./questions";

export type BaseId = keyof typeof data.bases;
export type FlavorId = keyof typeof data.flavors;
export type PersonalityId = `${FlavorId}-${BaseId}`;

export type Personality = {
  id: PersonalityId;
  base: BaseId;
  flavor: FlavorId;
  name: string; // "The Sunny Lion"
  tagline: string;
  traits: [string, string, string];
  power: string;
  weather: string;
  bg: string;
  ink: string;
};

export const BASE_IDS = Object.keys(data.bases) as BaseId[];
export const FLAVOR_IDS = Object.keys(data.flavors) as FlavorId[];

function build(flavor: FlavorId, base: BaseId): Personality {
  const b = data.bases[base], f = data.flavors[flavor];
  return {
    id: `${flavor}-${base}`, base, flavor,
    name: `The ${f.name} ${b.name}`,
    tagline: b.tagline,
    traits: [b.traits[0], b.traits[1], f.trait],
    power: b.power,
    weather: f.weather,
    bg: b.bg,
    ink: b.ink,
  };
}

export const PERSONALITIES = Object.fromEntries(
  FLAVOR_IDS.flatMap((f) => BASE_IDS.map((b) => [`${f}-${b}`, build(f, b)])),
) as Record<PersonalityId, Personality>;
export const PERSONALITY_IDS = Object.keys(PERSONALITIES) as PersonalityId[];
export const isPersonalityId = (s: string): s is PersonalityId => s in PERSONALITIES;

/** Links shared before there were 50 personalities still work. */
export const LEGACY_IDS: Record<string, PersonalityId> = {
  hustler: "sunny-hustler", baobab: "green-baobab", owl: "curious-owl", eagle: "sunny-eagle",
  tortoise: "cool-tortoise", jollof: "jollof-baobab", lion: "sunny-lion", spirit: "curious-spirit",
};

const n = (v: unknown) => (typeof v === "string" && /^\d$/.test(v) ? Number(v) : null);

/** The character, from how active they are and how much they sleep. */
export function baseFor(a: Answers): BaseId {
  const act = a.active_days, sleep = a.sleep_hours;
  const grid: Record<string, Record<string, BaseId>> = {
    "5+": { lt6: "hustler", "6-7": "eagle", "7-9": "lion", gt9: "cheetah" },
    "2-4": { lt6: "bee", "6-7": "spirit", "7-9": "baobab", gt9: "palm" },
    "0-1": { lt6: "owl", "6-7": "spirit", "7-9": "tortoise", gt9: "tortoise" },
  };
  return (typeof act === "string" && typeof sleep === "string" && grid[act]?.[sleep]) || "spirit";
}

/** A small, stable number from their answers, so ties go the same way every time but differ between people. */
function seed(a: Answers): number {
  const s = `${a.dob ?? ""}|${a.sex ?? ""}|${a.height ?? ""}`;
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** The flavour, from how they've been feeling (WHO-5) and whether they eat vegetables every day. */
export function flavorFor(a: Answers): FlavorId {
  const cheer = n(a.who1) ?? 0, calm = n(a.who2) ?? 0, interest = n(a.who5) ?? 0;
  const scores: Record<FlavorId, number> = {
    sunny: cheer,
    cool: calm,
    curious: interest,
    jollof: cheer >= 4 && interest >= 4 ? 5.5 : (cheer + interest) / 2 - 0.5,
    green: a.veg_daily === "yes" ? 3.5 : 0,
  };
  const best = Math.max(...Object.values(scores));
  const tied = FLAVOR_IDS.filter((f) => scores[f] === best);
  return tied[seed(a) % tied.length];
}

/** Their personality: flavour + character. Everyone lands on one of the 50, and each is a flattering one. */
export function personalityFor(a: Answers): PersonalityId {
  return `${flavorFor(a)}-${baseFor(a)}`;
}

/** The card image, and a small one for lists. */
export const cardImage = (id: PersonalityId, small = false) => `/personality/${id}${small ? "-sm" : ""}.png`;

/** The message that goes with the card when it's shared. */
export function shareText(id: PersonalityId, siteUrl: string) {
  return `I'm ${PERSONALITIES[id].name}! What's your health personality? Find out on Poveon: ${siteUrl}/personality/${id}?utm_source=personality`;
}
