/**
 * Period and cycle tracking: the maths behind the Cycle tracker. Pure, so it can be tested.
 * Estimates only, from the dates someone logs. Ovulation is taken as 14 days before the next period;
 * the fertile window is the 5 days before ovulation and the day after.
 */

export interface Period { start: string; end: string | null } // YYYY-MM-DD

const DAY = 86_400_000;
const toMs = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const dayStr = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);
export const addDays = (d: string, n: number) => dayStr(toMs(d) + n * DAY);

export interface CycleView {
  /** First day of the last period. */
  lmp: string;
  /** Day of the cycle today (day 1 = first day of the last period). */
  cycleDay: number;
  /** Average cycle length in days, from up to 6 recent cycles (28 if only one period is logged). */
  avgLength: number;
  /** Whether the average comes from her own dates. */
  fromHistory: boolean;
  shortest: number | null;
  longest: number | null;
  nextPeriod: string;
  ovulation: string;
  fertileFrom: string;
  fertileTo: string;
  /** Days past the expected period (0 if not late). */
  lateBy: number;
  /** Late by more than 7 days: a missed period. */
  missed: boolean;
  /** Cycles shorter than 21 or longer than 35 days, or varying by more than 7 days. */
  irregular: boolean;
  /** Average period length in days, when end dates are logged. */
  periodLength: number | null;
  /** Today falls in the fertile window. */
  fertileNow: boolean;
}

/** Clean, sort and de-duplicate logged periods (newest first). Starts in the future are dropped. */
export function cleanPeriods(list: Period[], today: string): Period[] {
  const seen = new Set<string>();
  return list
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.start) && p.start <= today && !seen.has(p.start) && seen.add(p.start))
    .map((p) => ({ start: p.start, end: p.end && /^\d{4}-\d{2}-\d{2}$/.test(p.end) && p.end >= p.start && daysBetween(p.start, p.end) <= 15 ? p.end : null }))
    .sort((a, b) => b.start.localeCompare(a.start));
}

export function cycleView(list: Period[], today: string): CycleView | null {
  const ps = cleanPeriods(list, today);
  if (!ps.length) return null;
  const lengths: number[] = [];
  for (let i = 0; i < ps.length - 1 && lengths.length < 6; i++) {
    const len = daysBetween(ps[i + 1].start, ps[i].start);
    if (len >= 15 && len <= 90) lengths.push(len);
  }
  const avg = lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : 28;
  const lmp = ps[0].start;
  const nextPeriod = addDays(lmp, avg);
  const ovulation = addDays(nextPeriod, -14);
  const fertileFrom = addDays(ovulation, -5), fertileTo = addDays(ovulation, 1);
  const lateBy = Math.max(0, daysBetween(nextPeriod, today));
  const shortest = lengths.length ? Math.min(...lengths) : null, longest = lengths.length ? Math.max(...lengths) : null;
  const ends = ps.filter((p) => p.end).map((p) => daysBetween(p.start, p.end!) + 1);
  return {
    lmp, cycleDay: daysBetween(lmp, today) + 1, avgLength: avg, fromHistory: lengths.length > 0, shortest, longest,
    nextPeriod, ovulation, fertileFrom, fertileTo, lateBy, missed: lateBy > 7,
    irregular: lengths.length >= 2 && (shortest! < 21 || longest! > 35 || longest! - shortest! > 7),
    periodLength: ends.length ? Math.round(ends.reduce((a, b) => a + b, 0) / ends.length) : null,
    fertileNow: today >= fertileFrom && today <= fertileTo,
  };
}

/** One line for Dr. Pove about her cycle. */
export function cycleLine(v: CycleView | null): string {
  if (!v) return "";
  const bits = [
    `Last period started ${v.lmp} (cycle day ${v.cycleDay})`,
    `cycle about ${v.avgLength} days${v.fromHistory ? "" : " (assumed, only one period logged)"}`,
    v.lateBy ? `period ${v.lateBy} days late${v.missed ? " (a missed period: pregnancy is possible until a test says otherwise)" : ""}` : `next period expected ${v.nextPeriod}`,
    v.irregular ? "cycles are irregular" : "",
  ];
  return bits.filter(Boolean).join("; ") + ".";
}
