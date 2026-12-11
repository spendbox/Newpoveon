/**
 * The days someone showed up: opened their dashboard or used a tool. Kept on this phone only,
 * for the "This week" strip on the dashboard. Nothing here is health data.
 */
const KEY = "poveon.days.v1";
const KEEP = 60;

/** The week (Monday first) that holds `day`, as YYYY-MM-DD strings. */
export function weekOf(day: string): string[] {
  const d = new Date(day + "T12:00:00Z");
  const back = (d.getUTCDay() + 6) % 7; // Monday = 0
  return Array.from({ length: 7 }, (_, i) => new Date(d.getTime() + (i - back) * 86400000).toISOString().slice(0, 10));
}

/** Days in a row up to `today` (or up to yesterday, if today isn't marked yet). */
export function streak(days: string[], today: string): number {
  const set = new Set(days);
  let d = new Date(today + "T12:00:00Z");
  if (!set.has(today)) d = new Date(d.getTime() - 86400000);
  let n = 0;
  while (set.has(d.toISOString().slice(0, 10))) { n++; d = new Date(d.getTime() - 86400000); }
  return n;
}

export function activeDays(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}

export function markActive(day: string) {
  try {
    const days = activeDays();
    if (days.includes(day)) return;
    localStorage.setItem(KEY, JSON.stringify([...days, day].sort().slice(-KEEP)));
  } catch { /* private mode: fine */ }
}
