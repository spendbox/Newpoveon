/**
 * Turns what was entered for a family member into a saved entry: cleaned data plus results.
 * The server always recomputes; it never trusts results sent from the browser.
 */
import { scoreAdult } from "./adult";
import { cleanElder, scoreElder } from "./elder";
import { cleanGrowth, scoreGrowth } from "./growth";
import { cleanHabits, scoreHabits } from "./habits";
import { ageInMonths, exactAgeInMonths, toolsFor, type EntryKind, type EntryMode, type Member } from "./members";
import { cleanMilestones, scoreMilestones } from "./milestones";
import { cleanPsc, scorePsc } from "./psc17";
import { cleanVaccines, vaccineStatus, vaccineSummary } from "./vaccines";

export interface Computed { data: Record<string, unknown>; result: Record<string, unknown> | null; status: "good" | "check" | "act" | null }

const dateOnly = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function computeEntry(kind: EntryKind, raw: unknown, m: Member, mode: EntryMode, today: Date = new Date()): Computed | null {
  if (!toolsFor(m, today).includes(kind)) return null;
  const months = ageInMonths(m.dob, today);
  switch (kind) {
    case "adult": {
      const r = scoreAdult(raw, m, mode);
      if (!r) return null;
      const worst = r.savedResults.cards.some((c) => c.status === "act") ? "act" : r.savedResults.cards.some((c) => c.status === "check") ? "check" : "good";
      return { data: r.saved, result: r.savedResults as unknown as Record<string, unknown>, status: worst };
    }
    case "elder": {
      const a = cleanElder(raw);
      if (!a) return null;
      const r = scoreElder(a);
      const status = r.parts.some((p) => p.status === "act") ? "act" : r.parts.some((p) => p.status === "check") ? "check" : "good";
      return { data: a as unknown as Record<string, unknown>, result: r as unknown as Record<string, unknown>, status };
    }
    case "growth": {
      const g = cleanGrowth(raw, dateOnly(today));
      if (!g || g.date < m.dob) return null;
      const [y, mo, d] = g.date.split("-").map(Number);
      const r = scoreGrowth(m.sex, exactAgeInMonths(m.dob, new Date(y, mo - 1, d)), g);
      if (!r.readings.length) return null;
      return { data: g as unknown as Record<string, unknown>, result: r as unknown as Record<string, unknown>, status: r.status };
    }
    case "vaccines": {
      const given = cleanVaccines(raw);
      if (!given) return null;
      const s = vaccineSummary(vaccineStatus(m.dob, m.sex, given, dateOnly(today)));
      return { data: { given }, result: { status: s.status, text: s.text }, status: s.status };
    }
    case "milestones": {
      const a = cleanMilestones(raw);
      if (!a) return null;
      const r = scoreMilestones(a);
      return r ? { data: a as unknown as Record<string, unknown>, result: r as unknown as Record<string, unknown>, status: r.status } : null;
    }
    case "psc": {
      const a = cleanPsc(raw);
      if (!a) return null;
      const r = scorePsc(a);
      return { data: { answers: a }, result: r as unknown as Record<string, unknown>, status: r.status };
    }
    case "habits": {
      const a = cleanHabits(raw, months);
      if (!a) return null;
      const r = scoreHabits(months, a);
      return { data: a as unknown as Record<string, unknown>, result: r as unknown as Record<string, unknown>, status: r.status };
    }
  }
}
