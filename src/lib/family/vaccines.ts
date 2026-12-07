/**
 * The Nigerian childhood immunisation schedule (National Programme on Immunization, NPHCDA).
 * The child's own vaccination card is the final word: states sometimes add or move vaccines.
 */
import type { Sex } from "./members";

export interface Dose { id: string; name: string; what: string }
export interface Visit { id: string; label: string; weeks: number; doses: Dose[]; onlyFor?: Sex; untilWeeks?: number }

const d = (id: string, name: string, what: string): Dose => ({ id, name, what });

export const SCHEDULE: Visit[] = [
  { id: "birth", label: "At birth", weeks: 0, doses: [
    d("bcg", "BCG", "Tuberculosis"), d("opv0", "OPV 0", "Polio (drops)"), d("hepb0", "Hepatitis B (birth dose)", "Hepatitis B"),
  ] },
  { id: "w6", label: "6 weeks", weeks: 6, doses: [
    d("opv1", "OPV 1", "Polio (drops)"), d("penta1", "Pentavalent 1", "Diphtheria, whooping cough, tetanus, hepatitis B, Hib"),
    d("pcv1", "PCV 1", "Pneumonia and meningitis"), d("rota1", "Rotavirus 1", "Severe diarrhoea"), d("ipv1", "IPV 1", "Polio (injection)"),
  ] },
  { id: "w10", label: "10 weeks", weeks: 10, doses: [
    d("opv2", "OPV 2", "Polio (drops)"), d("penta2", "Pentavalent 2", "Diphtheria, whooping cough, tetanus, hepatitis B, Hib"),
    d("pcv2", "PCV 2", "Pneumonia and meningitis"), d("rota2", "Rotavirus 2", "Severe diarrhoea"),
  ] },
  { id: "w14", label: "14 weeks", weeks: 14, doses: [
    d("opv3", "OPV 3", "Polio (drops)"), d("penta3", "Pentavalent 3", "Diphtheria, whooping cough, tetanus, hepatitis B, Hib"),
    d("pcv3", "PCV 3", "Pneumonia and meningitis"), d("rota3", "Rotavirus 3", "Severe diarrhoea"), d("ipv2", "IPV 2", "Polio (injection)"),
  ] },
  { id: "m6", label: "6 months", weeks: 26, doses: [d("vita1", "Vitamin A", "Then every 6 months until 5 years")] },
  { id: "m9", label: "9 months", weeks: 39, doses: [
    d("mcv1", "Measles 1", "Measles"), d("yf", "Yellow fever", "Yellow fever"), d("mena", "Meningitis A", "Meningitis"),
  ] },
  { id: "m15", label: "15 months", weeks: 65, doses: [d("mcv2", "Measles 2", "Measles (second dose)")] },
  { id: "hpv", label: "Girls 9 to 14 years", weeks: 9 * 52, untilWeeks: 15 * 52, onlyFor: "female", doses: [d("hpv", "HPV", "Cervical cancer (one dose)")] },
];

export const ALL_DOSES = SCHEDULE.flatMap((v) => v.doses.map((x) => x.id));

export type DoseState = "done" | "due" | "overdue" | "later";
export interface VisitStatus { visit: Visit; state: DoseState; dueDate: string; missing: Dose[] }

const addDays = (dob: string, days: number) => {
  const [y, m, dd] = dob.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, dd + days));
  return t.toISOString().slice(0, 10);
};

/**
 * Where a child is on the schedule, given which doses are ticked as given.
 * A visit is "due" from its age for 4 weeks, then "overdue" (catch-up is still worth doing).
 */
export function vaccineStatus(dob: string, sex: Sex, given: string[], today: string): VisitStatus[] {
  const have = new Set(given);
  return SCHEDULE.filter((v) => !v.onlyFor || v.onlyFor === sex).map((visit) => {
    const dueDate = addDays(dob, visit.weeks * 7);
    const missing = visit.doses.filter((x) => !have.has(x.id));
    let state: DoseState;
    if (!missing.length) state = "done";
    else if (dueDate > today) state = "later";
    else state = addDays(dob, visit.weeks * 7 + 28) < today && !visit.untilWeeks ? "overdue" : "due";
    if (visit.untilWeeks && state !== "done" && addDays(dob, visit.untilWeeks * 7) < today) state = "overdue";
    return { visit, state, dueDate, missing };
  });
}

export function vaccineSummary(rows: VisitStatus[]): { status: "good" | "check" | "act"; text: string; next: VisitStatus | null } {
  const overdue = rows.filter((r) => r.state === "overdue");
  const due = rows.filter((r) => r.state === "due");
  const next = due[0] ?? rows.find((r) => r.state === "later") ?? null;
  if (overdue.length)
    return { status: "act", next, text: `${overdue.reduce((n, r) => n + r.missing.length, 0)} vaccine${overdue.reduce((n, r) => n + r.missing.length, 0) === 1 ? "" : "s"} not ticked yet from earlier visits. It's not too late: take the card to a health centre and ask about catch-up doses.` };
  if (due.length) return { status: "check", next, text: `Due now: ${due.flatMap((r) => r.missing.map((x) => x.name)).join(", ")}. Routine vaccines are free at government health centres.` };
  return { status: "good", next, text: "Up to date with the schedule, as far as you've ticked." };
}

export function cleanVaccines(input: unknown): string[] | null {
  if (!input || typeof input !== "object") return null;
  const g = (input as Record<string, unknown>).given;
  if (!Array.isArray(g)) return null;
  return [...new Set(g.filter((x): x is string => typeof x === "string" && ALL_DOSES.includes(x)))];
}
