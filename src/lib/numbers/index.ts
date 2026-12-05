/**
 * "My body in numbers": lifetime figures worked out from a date of birth and a few habits.
 * Each stage of life gets its own typical rates (a baby's heart beats much faster than an adult's,
 * children sleep longer, and so on), and adulthood uses the person's own steps and sleep.
 * Every figure is an "about". Never anything about risk, weight or scores; the card never shows age.
 */
export type Steps = "low" | "some" | "active" | "very";
export const STEPS: Record<Steps, { label: string; hint: string; perDay: number }> = {
  low: { label: "Under 3,000", hint: "Mostly sitting", perDay: 2_500 },
  some: { label: "3,000 to 6,000", hint: "Some walking", perDay: 4_500 },
  active: { label: "6,000 to 10,000", hint: "On my feet a lot", perDay: 8_000 },
  very: { label: "Over 10,000", hint: "Very active", perDay: 11_500 },
};
export const isSteps = (x: unknown): x is Steps => typeof x === "string" && x in STEPS;
export const SLEEP_CHOICES = [5, 6, 7, 8, 9] as const;
export const isSleep = (x: unknown): x is number => typeof x === "number" && x >= 4 && x <= 10;

/**
 * Typical rates by stage of life. Heart and breathing rates are averages over a whole day (lower asleep,
 * higher on the move); blinks are per waking minute; children's steps and stride are typical for their age.
 */
type Stage = { from: number; to: number; bpm: number; breaths: number; litresMin: number; sleep: number; blinks: number; steps: number; stride: number };
export const STAGES: Stage[] = [
  { from: 0, to: 1, bpm: 125, breaths: 40, litresMin: 0.8, sleep: 14, blinks: 3, steps: 0, stride: 0 },
  { from: 1, to: 3, bpm: 110, breaths: 28, litresMin: 1.5, sleep: 12.5, blinks: 5, steps: 6_000, stride: 0.3 },
  { from: 3, to: 6, bpm: 100, breaths: 24, litresMin: 2.5, sleep: 11, blinks: 8, steps: 10_000, stride: 0.42 },
  { from: 6, to: 13, bpm: 88, breaths: 20, litresMin: 3.5, sleep: 10, blinks: 12, steps: 11_000, stride: 0.55 },
  { from: 13, to: 18, bpm: 78, breaths: 16, litresMin: 4.8, sleep: 9, blinks: 15, steps: 9_000, stride: 0.65 },
];
const ADULT = { bpm: 75, breaths: 14, litresMin: 5, blinks: 15 };

const TANKER_LITRES = 33_000, EARTH_KM = 40_075, LAGOS_KANO_KM = 1_000, MOON_DAYS = 29.53;
const DAY = 864e5, YEAR = 365.25;
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);

export type Inputs = { dob: string; steps?: Steps; sleep?: number; heightCm?: number | null };
export type StatKey = "breaths" | "walked" | "blood" | "sleep" | "blinks" | "moons" | "meals" | "days";
export type Stat = { key: StatKey; big: string; small: string; how: string };
export type BodyNumbers = { beats: number; beatsText: string; beatsPerSecond: number; stats: Stat[]; next: { beats: number; on: string }; asOf: string };

export function validDob(dob: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(parse(dob)) || new Date(parse(dob)).toISOString().slice(0, 10) !== dob) return false;
  const years = (parse(today) - parse(dob)) / DAY / YEAR;
  return years >= 5 && years <= 110;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-NG");
const million = (n: number) => `${fmt(n / 1e6)} million`;
const oneDp = (n: number) => (Math.round(n * 10) / 10).toString();
export const bigText = (n: number) => (n >= 1e9 ? `${(Math.floor(n / 1e7) / 100).toFixed(2)} billion` : million(n));

export function bodyNumbers({ dob, steps = "some", sleep = 7, heightCm = null }: Inputs, today: string): BodyNumbers {
  const ageDays = (parse(today) - parse(dob)) / DAY;
  const ageYears = ageDays / YEAR;
  const adultStride = ((heightCm && heightCm >= 120 && heightCm <= 220 ? heightCm : 165) * 0.415) / 100;
  const t = { beats: 0, breaths: 0, litres: 0, sleepH: 0, blinks: 0, km: 0 };
  const add = (days: number, r: { bpm: number; breaths: number; litresMin: number; sleep: number; blinks: number; steps: number; stride: number }) => {
    if (days <= 0) return;
    const mins = days * 1440;
    t.beats += mins * r.bpm; t.breaths += mins * r.breaths; t.litres += mins * r.litresMin;
    t.sleepH += days * r.sleep; t.blinks += days * (24 - r.sleep) * 60 * r.blinks; t.km += (days * r.steps * r.stride) / 1000;
  };
  for (const s of STAGES) add((Math.min(ageYears, s.to) - s.from) * YEAR, s);
  const adultDays = Math.max(0, ageYears - 18) * YEAR;
  add(adultDays, { ...ADULT, sleep, steps: STEPS[steps].perDay, stride: adultStride });

  // When the next round 50 million comes, at their adult pace (at least a week away).
  const perDay = ADULT.bpm * 1440, step = 5e7;
  let goal = Math.ceil(t.beats / step) * step;
  if (goal - t.beats < perDay * 7) goal += step;
  const on = new Date(parse(today) + ((goal - t.beats) / perDay) * DAY).toISOString().slice(0, 10);
  const laps = t.km / EARTH_KM;
  const meals = Math.max(0, ageDays - YEAR) * 3;

  return {
    beats: t.beats,
    beatsText: bigText(t.beats),
    beatsPerSecond: ADULT.bpm / 60,
    asOf: today,
    stats: [
      { key: "walked", big: laps >= 1 ? `${oneDp(laps)}×` : `${fmt(t.km / LAGOS_KANO_KM)}×`, small: laps >= 1 ? "around the world, on foot" : "Lagos to Kano, on foot",
        how: `About ${fmt(t.km)} km: your steps a day and stride from your height, plus typical walking as a child.` },
      { key: "sleep", big: `${oneDp(t.sleepH / 24 / YEAR)} yrs`, small: "spent asleep",
        how: `Babies sleep about 14 hours, teenagers about 9, then your own ${sleep} hours a night.` },
      { key: "breaths", big: million(t.breaths), small: "breaths taken", how: "About 40 a minute as a baby, slowing to about 14 as an adult." },
      { key: "blood", big: fmt(t.litres / TANKER_LITRES), small: "tanker trucks of blood pumped", how: `About ${million(t.litres)} litres. An adult heart pumps about 5 litres a minute; a 33,000-litre tanker for scale.` },
      { key: "blinks", big: million(t.blinks), small: "blinks", how: "About 15 a minute while awake as an adult, much less as a baby." },
      { key: "moons", big: fmt(Math.floor(ageDays / MOON_DAYS)), small: "full moons seen", how: "One every 29.5 days since you were born." },
      { key: "meals", big: fmt(meals), small: "meals eaten", how: "Three a day since your first birthday." },
      { key: "days", big: fmt(ageDays), small: "days lived", how: "Counted from your date of birth to today." },
    ],
    next: { beats: goal, on },
  };
}

/** Stats that go on the shareable card: none of them give away age as plainly as "days lived" would. */
export const CARD_STATS: StatKey[] = ["breaths", "walked", "blood", "sleep", "blinks", "moons"];

/** "1.4 billionth" / "900 millionth" */
export function milestoneText(beats: number): string {
  return beats >= 1e9 ? `${Number((beats / 1e9).toFixed(2))} billionth` : `${Math.round(beats / 1e6)} millionth`;
}

/** Only a first name, short and plain, so the image can't be used to post anything else. */
export function cleanName(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const n = x.trim().replace(/[^\p{L}\p{M}' -]/gu, "").slice(0, 16).trim();
  return n || null;
}

/**
 * Body-in-numbers settings from health-check answers, so the results page can show a ready-made card.
 * Sleep and steps are rough matches to the check's answer bands; height is their own.
 */
export function numbersFromAnswers(a: Record<string, unknown>, name = ""): { dob: string; steps: Steps; sleep: number; heightCm: number | null; name: string } | null {
  const dob = typeof a.dob === "string" ? a.dob : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const sleep = ({ lt6: 5, "6-7": 6, "7-9": 8, gt9: 9 } as Record<string, number>)[String(a.sleep_hours)] ?? 7;
  const steps: Steps = a.active_days === "5+" || a.active_daily === "yes" ? "active" : a.active_days === "2-4" ? "some" : a.active_days === "0-1" ? "low" : "some";
  const h = Number(a.height);
  return { dob, steps, sleep, heightCm: h >= 120 && h <= 220 ? Math.round(h) : null, name: cleanName(name) ?? "" };
}
