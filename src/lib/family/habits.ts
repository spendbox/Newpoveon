/**
 * Healthy habits for children, by age. Based on WHO guidelines on physical activity, sedentary
 * behaviour and sleep for children under 5 (2019) and 5–17 (2020), WHO deworming and vitamin A
 * guidance, and Nigeria's malaria programme (sleeping under a treated net).
 */

export interface Habit {
  id: string;
  question: string;
  /** Answer that counts as "doing well". */
  good: "yes" | "no";
  tip: string;
  from: number; // months
  to: number; // months (exclusive)
}

/** Recommended hours of sleep in 24 hours, naps included. */
export function sleepRange(months: number): [number, number] | null {
  if (months < 4) return null;
  if (months < 12) return [12, 16];
  if (months < 36) return [11, 14];
  if (months < 72) return [10, 13];
  if (months < 156) return [9, 12];
  if (months < 216) return [8, 10];
  return null;
}

export const HABITS: Habit[] = [
  { id: "tummy", question: "Do they get tummy time, at least 30 minutes a day spread through the day, while awake?", good: "yes", tip: "Tummy time while awake builds neck, back and arm strength. Start with a few minutes at a time.", from: 0, to: 12 },
  { id: "active_u5", question: "Do they get at least 3 hours of active play spread through the day?", good: "yes", tip: "Under-5s need about 3 hours of moving around each day: running, dancing, climbing, playing outside.", from: 12, to: 60 },
  { id: "active", question: "Are they active for at least 60 minutes a day, enough to get warm or out of breath?", good: "yes", tip: "School-age children need an hour a day of play or sport that gets them breathing hard.", from: 60, to: 216 },
  { id: "screen_u2", question: "Do they watch screens (TV, phone, tablet) on most days?", good: "no", tip: "WHO advises no screen time before age 2, apart from video calls with family. Talking, reading and singing help their brain more.", from: 0, to: 24 },
  { id: "screen_u5", question: "Do they watch screens for more than 1 hour on most days?", good: "no", tip: "For ages 2 to 4, WHO advises no more than 1 hour of screen time a day, and less is better.", from: 24, to: 60 },
  { id: "screen", question: "Do they spend more than 2 hours a day on screens for fun (not homework)?", good: "no", tip: "Try to keep fun screen time under 2 hours a day, and keep phones out of the bedroom at night.", from: 60, to: 216 },
  { id: "teeth", question: "Are their teeth brushed twice a day with fluoride toothpaste?", good: "yes", tip: "Brush twice a day from the first tooth: a smear of fluoride toothpaste under 3 years, a pea-sized amount after that.", from: 6, to: 216 },
  { id: "net", question: "Do they sleep under an insecticide-treated mosquito net every night?", good: "yes", tip: "A treated net every night is one of the best ways to prevent malaria. Free nets are often given at health centres.", from: 0, to: 216 },
  { id: "vita", question: "Have they had vitamin A in the last 6 months?", good: "yes", tip: "Children 6 months to 5 years should get vitamin A every 6 months. It's free at health centres and during immunisation days.", from: 6, to: 60 },
  { id: "deworm", question: "Have they been dewormed in the last 6 months?", good: "yes", tip: "From 1 year, deworming every 6 months helps growth and prevents anaemia. Ask a pharmacist or health centre.", from: 12, to: 216 },
  { id: "veg", question: "Do they eat fruit or vegetables every day?", good: "yes", tip: "Add fruit or vegetables to every meal: ugwu, spinach, garden egg, carrots, oranges, pawpaw, banana.", from: 12, to: 216 },
  { id: "sugary", question: "Do they have sugary drinks (soft drinks, sweetened juice, malt) on most days?", good: "no", tip: "Swap sugary drinks for water most days. They harm teeth and add weight without filling them up.", from: 24, to: 216 },
];

export function habitsFor(months: number): Habit[] {
  return HABITS.filter((h) => months >= h.from && months < h.to);
}

export interface HabitsInput { sleep?: number; answers: Record<string, "yes" | "no"> }

export function cleanHabits(input: unknown, months: number): HabitsInput | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const a = (r.answers && typeof r.answers === "object" ? r.answers : {}) as Record<string, unknown>;
  const answers: Record<string, "yes" | "no"> = {};
  for (const h of habitsFor(months)) {
    if (a[h.id] !== "yes" && a[h.id] !== "no") return null;
    answers[h.id] = a[h.id] as "yes" | "no";
  }
  const s = Number(r.sleep);
  const sleep = sleepRange(months) && Number.isFinite(s) && s >= 3 && s <= 20 ? Math.round(s * 2) / 2 : undefined;
  return { sleep, answers };
}

export function scoreHabits(months: number, input: HabitsInput) {
  const list = habitsFor(months);
  const tips: string[] = [];
  let met = 0;
  for (const h of list) {
    if (input.answers[h.id] === h.good) met++;
    else tips.push(h.tip);
  }
  const range = sleepRange(months);
  let total = list.length;
  if (range && input.sleep !== undefined) {
    total++;
    if (input.sleep >= range[0] && input.sleep <= range[1]) met++;
    else tips.unshift(input.sleep < range[0]
      ? `At this age children need ${range[0]} to ${range[1]} hours of sleep a day${months < 72 ? ", naps included" : ""}. A regular bedtime and no screens in the hour before bed help.`
      : `${input.sleep} hours is more than the usual ${range[0]} to ${range[1]}. If they still seem very tired, mention it to a doctor.`);
  }
  const status: "good" | "check" = tips.length <= 1 ? "good" : "check";
  return { met, total, tips, status, summary: `${met} of ${total} healthy habits in place.` };
}
