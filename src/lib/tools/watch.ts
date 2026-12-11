/**
 * Family Watch: how a single home reading is judged, and when the family gets an alert.
 * Blood pressure uses home thresholds (ESH 2023, see bp.ts). Blood sugar (mg/dL), ADA 2025:
 * under 70 is low; fasting 126+ or random 200+ is high; 300+ needs a doctor soon.
 */
export type WatchStatus = "good" | "check" | "act" | "urgent";
export type SugarWhen = "fasting" | "random";

export function bpStatus(sys: number, dia: number): WatchStatus {
  if (sys >= 180 || dia >= 110) return "urgent";
  if (sys >= 160 || dia >= 100) return "act";
  if (sys >= 135 || dia >= 85 || sys < 90) return "check";
  return "good";
}

export function sugarStatus(mgdl: number, when: SugarWhen): WatchStatus {
  if (mgdl < 54 || mgdl >= 400) return "urgent";
  if (mgdl < 70 || mgdl >= 300) return "act";
  if (when === "fasting" ? mgdl >= 126 : mgdl >= 200) return "check";
  return "good";
}

/** Watchers are emailed for readings that need action. */
export const alerts = (s: WatchStatus) => s === "act" || s === "urgent";

export const STATUS_WORD: Record<WatchStatus, string> = { good: "Normal", check: "A bit high", act: "High", urgent: "Very high" };

export function statusWord(s: WatchStatus, kind: "bp" | "sugar", value?: number) {
  if (kind === "bp" && s === "check" && value !== undefined && value < 90) return "Low";
  if (kind === "sugar" && value !== undefined && value < 70) return s === "urgent" ? "Very low" : "Low";
  return STATUS_WORD[s];
}

export const sugarToMgdl = (v: number, unit: "mg/dL" | "mmol/L") => Math.round(unit === "mmol/L" ? v * 18 : v);
