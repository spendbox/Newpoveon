/**
 * Sleep Reset maths (CBT-I sleep restriction). Spielman AJ 1987; AASM guidance (Edinger JD 2021):
 * sleep efficiency = time asleep / time in bed. Window = average sleep time, never under 5.5 hours.
 * Each week: efficiency ≥ 90% → add 15 min; < 85% → take off 15 min (not below 5.5 h); else keep.
 */
export interface Night { day: string; bed: string; up: string; latency: number; wakeMins: number; quality: number }

const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

/** Minutes in bed and asleep for one night. Bedtime after midnight counts as the same night. */
export function nightStats(n: Night) {
  let inBed = mins(n.up) - mins(n.bed);
  if (inBed <= 0) inBed += 24 * 60;
  const asleep = Math.max(0, inBed - n.latency - n.wakeMins);
  return { inBed, asleep, efficiency: inBed ? asleep / inBed : 0 };
}

export function weekStats(nights: Night[]) {
  if (!nights.length) return null;
  const s = nights.map(nightStats);
  const inBed = s.reduce((a, x) => a + x.inBed, 0) / s.length;
  const asleep = s.reduce((a, x) => a + x.asleep, 0) / s.length;
  return { inBed, asleep, efficiency: inBed ? asleep / inBed : 0, nights: nights.length };
}

export const MIN_WINDOW = 330;

/** The first window: average time asleep, rounded to 15 minutes, at least 5.5 hours. */
export const firstWindow = (avgAsleep: number) => Math.max(MIN_WINDOW, Math.round(avgAsleep / 15) * 15);

export function nextWindow(window: number, efficiency: number) {
  if (efficiency >= 0.9) return window + 15;
  if (efficiency < 0.85) return Math.max(MIN_WINDOW, window - 15);
  return window;
}

/** Bedtime from a fixed wake-up time and a window, as HH:MM. */
export function bedtime(wake: string, window: number) {
  const t = (mins(wake) - window + 24 * 60) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export const hm = (m: number) => `${Math.floor(m / 60)}h ${String(Math.round(m % 60)).padStart(2, "0")}m`;
