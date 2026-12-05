/**
 * "My body in numbers": fun, rounded lifetime figures worked out from a date of birth.
 * Typical adult averages, so every figure is an "about". Never anything about risk, weight or scores,
 * and the card never shows the person's age.
 */
export type Activity = "low" | "some" | "lots";
export const isActivity = (x: unknown): x is Activity => x === "low" || x === "some" || x === "lots";

/** Kilometres walked a day, from about age 1. */
const KM_A_DAY: Record<Activity, number> = { low: 2.5, some: 3.8, lots: 6 };
const BEATS_A_MIN = 75, BREATHS_A_MIN = 15, LITRES_A_MIN = 5, BLINKS_A_DAY = 14_400;
const TANKER_LITRES = 33_000, EARTH_KM = 40_075, MOON_DAYS = 29.53;

export type Stat = { key: "breaths" | "walked" | "blood" | "sleep" | "blinks" | "moons"; big: string; small: string };
export type BodyNumbers = { beats: number; beatsText: string; stats: Stat[]; next: { beats: number; on: string } };

const DAY = 864e5;
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);

export function validDob(dob: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(parse(dob)) || new Date(parse(dob)).toISOString().slice(0, 10) !== dob) return false;
  const years = (parse(today) - parse(dob)) / DAY / 365.25;
  return years >= 5 && years <= 110;
}

const million = (n: number) => `${Math.round(n / 1e6).toLocaleString("en-NG")} million`;
const oneDp = (n: number) => (Math.round(n * 10) / 10).toString();

export function bodyNumbers(dob: string, today: string, activity: Activity = "some"): BodyNumbers {
  const days = (parse(today) - parse(dob)) / DAY;
  const perDay = (perMin: number) => perMin * 60 * 24;
  const beats = days * perDay(BEATS_A_MIN);
  const walked = Math.max(0, days - 365) * KM_A_DAY[activity];
  const laps = walked / EARTH_KM;
  // The next round hundred million heartbeats.
  const goal = Math.ceil(beats / 1e8) * 1e8 + (Math.ceil(beats / 1e8) * 1e8 - beats < perDay(BEATS_A_MIN) * 7 ? 1e8 : 0);
  const on = new Date(parse(dob) + (goal / perDay(BEATS_A_MIN)) * DAY).toISOString().slice(0, 10);
  return {
    beats,
    beatsText: beats >= 1e9 ? `${(Math.floor(beats / 1e7) / 100).toFixed(2)} billion` : million(beats),
    stats: [
      { key: "breaths", big: million(days * perDay(BREATHS_A_MIN)), small: "breaths taken" },
      laps >= 1
        ? { key: "walked", big: `${oneDp(laps)}×`, small: "around the world, on foot" }
        : { key: "walked", big: `${Math.round(walked).toLocaleString("en-NG")} km`, small: "walked, on foot" },
      { key: "blood", big: Math.round((days * perDay(LITRES_A_MIN)) / TANKER_LITRES).toLocaleString("en-NG"), small: "tanker trucks of blood pumped" },
      { key: "sleep", big: `${oneDp(days / 365.25 / 3)} yrs`, small: "spent asleep" },
      { key: "blinks", big: million(days * BLINKS_A_DAY), small: "blinks" },
      { key: "moons", big: Math.floor(days / MOON_DAYS).toLocaleString("en-NG"), small: "full moons seen" },
    ],
    next: { beats: goal, on },
  };
}

/** "1.4 billionth" / "900 millionth" */
export function milestoneText(beats: number): string {
  return beats >= 1e9 ? `${(beats / 1e9).toFixed(1).replace(/\.0$/, "")} billionth` : `${Math.round(beats / 1e6)} millionth`;
}

/** Only a first name, short and plain, so the image can't be used to post anything else. */
export function cleanName(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const n = x.trim().replace(/[^\p{L}\p{M}' -]/gu, "").slice(0, 16).trim();
  return n || null;
}
