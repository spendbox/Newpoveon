/**
 * Chooses cards for one person. Pure and deterministic: the same person on the same day always gets
 * the same three cards, and they work through their whole personal list before anything repeats.
 */
import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";
import { LIBRARY } from "./library";
import { FLAG_ORDER, FLAG_WHY, type Card, type Flag, type Profile } from "./types";

/** Works out the flags from a check. Uses the results where they exist, and a few answers. */
export function profileFrom(a: Answers | null, r: Results | null): Profile {
  const f = new Set<Flag>();
  const card = (id: string) => r?.cards.find((c) => c.id === id);
  const notGood = (id: string) => { const c = card(id); return !!c && c.status !== "good"; };
  const ans = a ?? {};

  const bp = card("bp");
  if ((bp && bp.status === "act") || ans.told_high_bp === "yes" || ans.bp_meds === "yes") f.add("bp");
  if (bp?.value === "Unknown" || ans.bp_known === "no") f.add("bpUnknown");
  const dm = card("diabetes");
  if (ans.diabetes_dx === "yes" || dm?.value === "Diagnosed") f.add("diabetes");
  else if (dm && dm.status !== "good") f.add("sugar");
  if (r?.heart && card("heart")?.status !== "good") f.add("heart");
  if (ans.cvd_history === "yes") f.add("heart");
  if (notGood("kidney")) f.add("kidney");
  const body = card("body");
  if (body && body.status !== "good" && !/under/i.test(body.value)) f.add("weight");
  if (notGood("sleep")) f.add("sleep");
  if (ans.snore === "yes") f.add("snore");
  if (notGood("mood")) f.add("mood");
  if (notGood("anxiety")) f.add("worry");
  if (notGood("wellbeing")) f.add("lowWellbeing");
  if (notGood("alcohol")) f.add("alcohol");
  if (ans.drinks === "yes") f.add("drinks");
  if (ans.smoking === "current" || notGood("smoking") && ans.smoking !== "former") f.add("smoke");
  if (notGood("activity")) f.add("inactive");
  if (ans.veg_daily === "no") f.add("lowVeg");

  return { flags: f, sex: r?.sex ?? null, age: r?.age ?? null };
}

/** The most important of this person's flags that the card speaks to, or null if it's a general card for them. */
export function matchOf(c: Card, p: Profile): Flag | null {
  for (const flag of FLAG_ORDER) if (c.need.includes(flag) && p.flags.has(flag)) return flag;
  return null;
}

export function eligible(c: Card, p: Profile): boolean {
  if (c.sex && p.sex && c.sex !== p.sex) return false;
  if (c.sex && !p.sex) return false;
  if (c.minAge && (p.age ?? 0) < c.minAge) return false;
  return c.forAll || matchOf(c, p) !== null;
}

/* ------------------------------------------------------------------ deterministic shuffle */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function shuffle<T>(xs: T[], seed: string): T[] {
  const out = [...xs];
  let s = hash(seed) || 1;
  const rand = () => { s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) >>> 0; return s / 4294967296; };
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Takes turns between groups so one topic doesn't crowd out the others. */
function roundRobin<T>(groups: T[][]): T[] {
  const out: T[] = [];
  for (let i = 0; groups.some((g) => i < g.length); i++) for (const g of groups) if (i < g.length) out.push(g[i]);
  return out;
}

export type Pick = { card: Card; flag: Flag | null; reason: string | null };

/** All the cards for this person, most personal first, topics mixed. */
export function deck(p: Profile, seed: string, library: Card[] = LIBRARY): Pick[] {
  const picks = library.filter((c) => eligible(c, p)).map((card) => {
    const flag = matchOf(card, p);
    return { card, flag, reason: flag ? FLAG_WHY[flag] : null };
  });
  const byFlag = FLAG_ORDER.filter((f) => p.flags.has(f))
    .map((f) => shuffle(picks.filter((x) => x.flag === f), `${seed}:${f}`));
  const general = shuffle(picks.filter((x) => !x.flag), `${seed}:general`);
  return [...roundRobin(byFlag), ...general];
}

/** Days since 1 Jan 2025, from a "YYYY-MM-DD" day. */
export function dayNumber(day: string): number {
  return Math.floor((Date.parse(`${day}T00:00:00Z`) - Date.UTC(2025, 0, 1)) / 864e5);
}

/**
 * Today's three: a new habit, one card about their own results, and one more to keep things varied
 * (a quick win, a fact, a swap, a challenge or a check-up). Each slot moves one step a day through its list.
 */
export function todaysCards(p: Profile, seed: string, day: string, library: Card[] = LIBRARY): Pick[] {
  const all = deck(p, seed, library);
  const d = Math.max(0, dayNumber(day));
  const habits = all.filter((x) => x.card.kind === "habit");
  const personal = all.filter((x) => x.card.kind !== "habit" && x.flag);
  const rest = all.filter((x) => x.card.kind !== "habit");
  const out: Pick[] = [];
  const take = (list: Pick[], i: number) => {
    for (let k = 0; k < list.length; k++) {
      const x = list[(i + k) % list.length];
      if (!out.some((o) => o.card.id === x.card.id)) { out.push(x); return; }
    }
  };
  if (habits.length) take(habits, d);
  if (personal.length) take(personal, d);
  // The third card is about something else, so the day doesn't feel like one topic three times.
  const used = new Set(out.map((x) => x.flag));
  const other = rest.filter((x) => !x.flag || !used.has(x.flag));
  if (other.length) take(other, d * 5 + 2);
  else if (rest.length) take(rest, d * 5 + 2);
  while (out.length < 3 && out.length < all.length) take(all, d + out.length);
  return out;
}

export const cardById = (id: string, library: Card[] = LIBRARY): Card | undefined => library.find((c) => c.id === id);
