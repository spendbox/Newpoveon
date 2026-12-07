/**
 * Children's growth on the WHO charts.
 * Data: WHO Child Growth Standards (0–5 years, 2006) and WHO Growth Reference (5–19 years, 2007),
 * one row per month of age as [L, M, S]. Values between months are interpolated.
 * Method: the WHO LMS formula, z = ((X/M)^L − 1) / (L·S), with WHO's adjustment for weight and BMI
 * beyond ±3 SD.
 */
import table from "./who-growth.json";
import type { Sex } from "./members";

export type Measure = "weight" | "height" | "bmi";
type Row = [number, number, number];
const TABLES = table.tables as unknown as Record<string, Row[]>;

/** The oldest age (in months) each measure has a chart for. */
export const MAX_MONTHS: Record<Measure, number> = { weight: 120, height: 228, bmi: 228 };

export function lms(measure: Measure, sex: Sex, months: number): Row | null {
  const t = TABLES[`${measure}_${sex}`];
  if (!t || months < 0 || months > t.length - 1) return null;
  const i = Math.floor(months);
  const f = months - i;
  if (f === 0 || i + 1 >= t.length) return t[i];
  const [a, b] = [t[i], t[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** The measurement at a given z-score (used to draw the chart lines). */
export function valueAtZ([L, M, S]: Row, z: number): number {
  return L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
}

export function zScore(measure: Measure, sex: Sex, months: number, x: number): number | null {
  const r = lms(measure, sex, months);
  if (!r || !(x > 0)) return null;
  const [L, M, S] = r;
  let z = L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
  // WHO restricted application of the LMS method for weight and BMI beyond ±3 SD.
  if (measure !== "height" && Math.abs(z) > 3) {
    const sd3 = valueAtZ(r, 3 * Math.sign(z));
    const sd2 = valueAtZ(r, 2 * Math.sign(z));
    z = Math.sign(z) * 3 + (x - sd3) / Math.abs(sd3 - sd2);
  }
  return Math.round(z * 100) / 100;
}

/** Normal distribution: z-score to percentile (0–100). */
export function percentile(z: number): number {
  // Abramowitz–Stegun 7.1.26 approximation of erf.
  const t = 1 / (1 + 0.3275911 * Math.abs(z / Math.SQRT2));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  const p = 0.5 * (1 + Math.sign(z) * y);
  return Math.round(p * 1000) / 10;
}

export type GrowthStatus = "good" | "check" | "act";
export interface GrowthReading {
  measure: Measure;
  value: number;
  z: number;
  centile: number;
  status: GrowthStatus;
  label: string;
}

/** Plain words for "13th percentile": out of 100 children of the same age and sex. */
export function centileText(c: number): string {
  if (c < 1) return "lower than 99 in 100 children of the same age and sex";
  if (c > 99) return "higher than 99 in 100 children of the same age and sex";
  const n = Math.round(c);
  return `higher than about ${n} in 100 children of the same age and sex`;
}

function classify(measure: Measure, z: number, months: number): Pick<GrowthReading, "status" | "label"> {
  if (measure === "height") {
    if (z < -3) return { status: "act", label: "Much shorter than expected" };
    if (z < -2) return { status: "check", label: "Shorter than expected" };
    return { status: "good", label: "On track" };
  }
  if (measure === "weight") {
    if (z < -3) return { status: "act", label: "Much lighter than expected" };
    if (z < -2) return { status: "check", label: "Lighter than expected" };
    return { status: "good", label: "On track" };
  }
  // BMI-for-age. Under 5 years uses the WHO standards' cut-offs; 5–19 years uses the 2007 reference's.
  if (months < 60) {
    if (z > 3) return { status: "act", label: "Very heavy for their height" };
    if (z > 2) return { status: "check", label: "Heavy for their height" };
    if (z > 1) return { status: "check", label: "A little heavy for their height" };
    if (z < -3) return { status: "act", label: "Very thin for their height" };
    if (z < -2) return { status: "check", label: "Thin for their height" };
    return { status: "good", label: "On track" };
  }
  if (z > 2) return { status: "act", label: "Very heavy for their height" };
  if (z > 1) return { status: "check", label: "Heavy for their height" };
  if (z < -3) return { status: "act", label: "Very thin for their height" };
  if (z < -2) return { status: "check", label: "Thin for their height" };
  return { status: "good", label: "On track" };
}

export interface GrowthInput { date: string; weight?: number; height?: number }
export interface GrowthResult { months: number; readings: GrowthReading[]; status: GrowthStatus; summary: string }

/** Score one visit's measurements for a child of this sex and age (in months, with a fraction). */
export function scoreGrowth(sex: Sex, months: number, input: GrowthInput): GrowthResult {
  const readings: GrowthReading[] = [];
  const add = (measure: Measure, value: number | undefined) => {
    if (value === undefined || months > MAX_MONTHS[measure]) return;
    const z = zScore(measure, sex, months, value);
    if (z === null) return;
    readings.push({ measure, value, z, centile: percentile(z), ...classify(measure, z, months) });
  };
  add("weight", input.weight);
  add("height", input.height);
  if (input.weight && input.height) add("bmi", Math.round((input.weight / (input.height / 100) ** 2) * 10) / 10);
  const rank = { good: 0, check: 1, act: 2 } as const;
  const status = readings.reduce<GrowthStatus>((s, r) => (rank[r.status] > rank[s] ? r.status : s), "good");
  const summary =
    status === "good"
      ? "Growing well on the WHO charts. Measure again at the next clinic visit or in a few months, and look at the line over time."
      : status === "check"
        ? "One reading is outside the usual range. A single measurement can be off, so measure carefully again, and show the chart to a doctor or nurse at the next visit."
        : "This is well outside the usual range. Please measure again carefully and show a doctor or nurse soon, so they can check feeding, health and growth.";
  return { months: Math.round(months * 10) / 10, readings, status, summary };
}

/** Clean measurements from the browser. Weight 1–150 kg, height 40–210 cm. */
export function cleanGrowth(input: unknown, todayStr: string): GrowthInput | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const date = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date <= todayStr ? r.date : null;
  const w = Number(r.weight), h = Number(r.height);
  const weight = Number.isFinite(w) && w >= 1 && w <= 150 ? Math.round(w * 100) / 100 : undefined;
  const height = Number.isFinite(h) && h >= 40 && h <= 210 ? Math.round(h * 10) / 10 : undefined;
  if (!date || (weight === undefined && height === undefined)) return null;
  return { date, weight, height };
}

/** Lines for the chart: the 3rd, 15th, 50th, 85th and 97th percentiles, every month in range. */
export const CHART_Z = [-1.881, -1.036, 0, 1.036, 1.881];
export function chartLines(measure: Measure, sex: Sex, from: number, to: number): { months: number; values: number[] }[] {
  const out: { months: number; values: number[] }[] = [];
  for (let m = Math.max(0, Math.floor(from)); m <= Math.min(MAX_MONTHS[measure], Math.ceil(to)); m++) {
    const r = lms(measure, sex, m);
    if (r) out.push({ months: m, values: CHART_Z.map((z) => Math.round(valueAtZ(r, z) * 100) / 100) });
  }
  return out;
}
