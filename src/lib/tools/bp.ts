/**
 * Home blood pressure: the 7-day protocol and how to read the average.
 * ESH 2023 (Mancia G, et al. J Hypertens 2023): two readings, morning and evening, for 7 days (at
 * least 3), discard day 1, average the rest. Home hypertension starts at 135/85, not 140/90.
 * Grade 2 at home ≈ 160/100 by the office-to-home offset; 180/110 or more needs care the same day.
 */
export interface Reading { day: string; slot: "am" | "pm"; sys: number; dia: number; pulse?: number }

export type HomeBp = "normal" | "high-normal" | "high" | "high2" | "very-high";

export function homeClass(sys: number, dia: number): HomeBp {
  if (sys >= 180 || dia >= 110) return "very-high";
  if (sys >= 160 || dia >= 100) return "high2";
  if (sys >= 135 || dia >= 85) return "high";
  if (sys >= 125 || dia >= 80) return "high-normal";
  return "normal";
}

export const HOME_LABEL: Record<HomeBp, { word: string; tone: "good" | "check" | "act"; advice: string }> = {
  normal: { word: "Normal", tone: "good", advice: "Your home blood pressure is in the healthy range. Check it again in a year, or sooner if a doctor asks." },
  "high-normal": { word: "Slightly raised", tone: "check", advice: "Not high blood pressure, but close. Less salt and seasoning cubes, more walking and less alcohol can bring it down. Check again in 6 months." },
  high: { word: "High", tone: "act", advice: "This is high blood pressure at home. Show this report to a doctor in the next few weeks. Lifestyle changes help, and you may need medicine." },
  high2: { word: "Very high", tone: "act", advice: "Your average is well above the healthy range. Please see a doctor within a week and take this report with you." },
  "very-high": { word: "Dangerously high", tone: "act", advice: "See a doctor today. If you have chest pain, a bad headache, weakness, trouble speaking or blurred vision, call 112 now." },
};

/** True when a single reading needs action now. */
export const urgent = (sys: number, dia: number) => sys >= 180 || dia >= 110;

/** Average of readings from day 2 onwards (day 1 is a practice day), once there are at least 3 days. */
export function weekAverage(readings: Reading[]) {
  const days = [...new Set(readings.map((r) => r.day))].sort();
  const usable = days.length >= 2 ? readings.filter((r) => r.day !== days[0]) : readings;
  const usedDays = new Set(usable.map((r) => r.day)).size;
  if (!usable.length) return null;
  const sys = Math.round(usable.reduce((s, r) => s + r.sys, 0) / usable.length);
  const dia = Math.round(usable.reduce((s, r) => s + r.dia, 0) / usable.length);
  const pulses = usable.filter((r) => r.pulse);
  const pulse = pulses.length ? Math.round(pulses.reduce((s, r) => s + r.pulse!, 0) / pulses.length) : null;
  return { sys, dia, pulse, count: usable.length, days: usedDays, enough: usedDays >= 3, cls: homeClass(sys, dia) };
}
