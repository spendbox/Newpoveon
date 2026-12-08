/**
 * Checks for older family members (60+), answered together or by the person who cares for them.
 *  - FRAIL scale (Morley et al., 2012): 5 items, 0 robust, 1–2 pre-frail, 3–5 frail.
 *  - CDC STEADI "Stay Independent" falls check (12 statements; 4 or more points may mean a higher
 *    risk of falling).
 *  - Number of regular medicines (5 or more: ask for a medicine review).
 *  - Eyes and ears.
 */

export const FATIGUE_OPTIONS = [
  { value: "all", label: "All of the time" }, { value: "most", label: "Most of the time" }, { value: "some", label: "Some of the time" },
  { value: "little", label: "A little of the time" }, { value: "none", label: "None of the time" },
] as const;

export const ILLNESSES = [
  ["hypertension", "High blood pressure"], ["diabetes", "Diabetes"], ["cancer", "Cancer (other than a minor skin cancer)"], ["lung", "Chronic lung disease"],
  ["heart_attack", "Heart attack"], ["heart_failure", "Heart failure"], ["angina", "Angina (chest pain from the heart)"], ["asthma", "Asthma"],
  ["arthritis", "Arthritis"], ["stroke", "Stroke"], ["kidney", "Kidney disease"],
] as const;
type IllnessId = (typeof ILLNESSES)[number][0];

/** STEADI "Stay Independent" statements and their points, word for word. */
export const STEADI = [
  ["s1", "I have fallen in the past year.", 2], ["s2", "I use or have been advised to use a cane or walker to get around safely.", 2],
  ["s3", "Sometimes I feel unsteady when I am walking.", 1], ["s4", "I steady myself by holding onto furniture when walking at home.", 1],
  ["s5", "I am worried about falling.", 1], ["s6", "I need to push with my hands to stand up from a chair.", 1],
  ["s7", "I have some trouble stepping up onto a curb.", 1], ["s8", "I often have to rush to the toilet.", 1],
  ["s9", "I have lost some feeling in my feet.", 1], ["s10", "I take medicine that sometimes makes me feel light-headed or more tired than usual.", 1],
  ["s11", "I take medicine to help me sleep or improve my mood.", 1], ["s12", "I often feel sad or depressed.", 1],
] as const;

export const MEDS_OPTIONS = [
  { value: "0", label: "None" }, { value: "1-4", label: "1 to 4" }, { value: "5-9", label: "5 to 9" }, { value: "10+", label: "10 or more" },
] as const;

export interface ElderInput {
  fatigue: (typeof FATIGUE_OPTIONS)[number]["value"];
  stairs: boolean;
  walk: boolean;
  illnesses: IllnessId[];
  weightNow?: number;
  weightYearAgo?: number;
  steadi: Record<string, boolean>;
  meds: (typeof MEDS_OPTIONS)[number]["value"];
  seeing: boolean;
  hearing: boolean;
}

export function cleanElder(input: unknown): ElderInput | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const fatigue = FATIGUE_OPTIONS.find((o) => o.value === r.fatigue)?.value;
  const meds = MEDS_OPTIONS.find((o) => o.value === r.meds)?.value;
  if (!fatigue || !meds || typeof r.stairs !== "boolean" || typeof r.walk !== "boolean" || typeof r.seeing !== "boolean" || typeof r.hearing !== "boolean") return null;
  const ids = ILLNESSES.map((i) => i[0]) as string[];
  const illnesses = Array.isArray(r.illnesses) ? ([...new Set(r.illnesses)].filter((x) => ids.includes(x as string)) as IllnessId[]) : [];
  const s = (r.steadi && typeof r.steadi === "object" ? r.steadi : {}) as Record<string, unknown>;
  const steadi: Record<string, boolean> = {};
  for (const [id] of STEADI) {
    if (typeof s[id] !== "boolean") return null;
    steadi[id] = s[id] as boolean;
  }
  const kg = (v: unknown) => { const n = Number(v); return v !== undefined && v !== null && v !== "" && Number.isFinite(n) && n >= 25 && n <= 250 ? Math.round(n * 10) / 10 : undefined; };
  return { fatigue, stairs: r.stairs, walk: r.walk, illnesses, weightNow: kg(r.weightNow), weightYearAgo: kg(r.weightYearAgo), steadi, meds, seeing: r.seeing, hearing: r.hearing };
}

export type ElderStatus = "good" | "check" | "act";
export interface ElderPart { id: "frail" | "falls" | "meds" | "senses"; title: string; status: ElderStatus; value: string; summary: string }

export function scoreElder(a: ElderInput): { parts: ElderPart[]; frail: number; falls: number } {
  const weightLoss = a.weightNow && a.weightYearAgo ? (a.weightYearAgo - a.weightNow) / a.weightYearAgo > 0.05 : false;
  const frail = [a.fatigue === "all" || a.fatigue === "most", a.stairs, a.walk, a.illnesses.length >= 5, weightLoss].filter(Boolean).length;
  const falls = STEADI.reduce((n, [id, , pts]) => n + (a.steadi[id] ? pts : 0), 0);
  const parts: ElderPart[] = [];

  parts.push(
    frail >= 3
      ? { id: "frail", title: "Strength and energy", status: "act", value: "Frail", summary: `FRAIL score ${frail} out of 5. Frailty can often be slowed or improved with a check-up, good food with enough protein, and gentle strength exercise. Ask a doctor for a review.` }
      : frail >= 1
        ? { id: "frail", title: "Strength and energy", status: "check", value: "Some early signs", summary: `FRAIL score ${frail} out of 5 (pre-frail). This is the best time to act: daily walking, sit-to-stand practice, and meals with beans, eggs, fish or meat help keep strength.` }
        : { id: "frail", title: "Strength and energy", status: "good", value: "Strong", summary: "FRAIL score 0 out of 5. Keep moving every day to stay that way." },
  );
  parts.push(
    falls >= 4
      ? { id: "falls", title: "Risk of falling", status: "act", value: "May be at risk", summary: `Falls score ${falls} out of 14. Ask a doctor to check balance, feet, eyesight and medicines. At home: good lighting at night, no loose mats, and a rail or something firm to hold in the bathroom.` }
      : { id: "falls", title: "Risk of falling", status: falls >= 2 ? "check" : "good", value: falls >= 2 ? "Some things to watch" : "Steady", summary: `Falls score ${falls} out of 14, below the level that suggests a higher risk.${falls >= 2 ? " Keep floors clear and the way to the toilet lit at night." : ""}` },
  );
  const manyMeds = a.meds === "5-9" || a.meds === "10+";
  parts.push(
    manyMeds
      ? { id: "meds", title: "Medicines", status: "check", value: `${a.meds === "10+" ? "10 or more" : "5 to 9"} medicines`, summary: "Taking 5 or more medicines raises the chance of side effects, dizziness and falls. Bring every medicine, including herbal ones, to a doctor or pharmacist and ask for a medicine review." }
      : { id: "meds", title: "Medicines", status: "good", value: a.meds === "0" ? "No regular medicines" : "1 to 4 medicines", summary: "Keep a written list of medicines and doses, and bring it to every clinic visit." },
  );
  const senses = [a.seeing && "seeing", a.hearing && "hearing"].filter(Boolean) as string[];
  parts.push(
    senses.length
      ? { id: "senses", title: "Eyes and ears", status: "check", value: `Trouble ${senses.join(" and ")}`, summary: `${a.seeing ? "An eye check can find cataract or glaucoma, which are treatable. " : ""}${a.hearing ? "A hearing test helps: hearing aids keep people connected and may protect memory." : ""}`.trim() }
      : { id: "senses", title: "Eyes and ears", status: "good", value: "No trouble", summary: "Have the eyes checked every 1 to 2 years after 60, for glaucoma and cataract." },
  );
  return { parts, frail, falls };
}

/**
 * Reuse the health check's answers in "Staying strong and steady", so nothing is asked twice:
 * who answered, current weight, and illnesses a doctor already named.
 */
export function elderKnown(adult: { mode: "together" | "proxy" | "link"; data: unknown }): { mode?: "together" | "proxy"; weight?: number; illnesses?: string[] } {
  const a = (adult.data ?? {}) as Record<string, unknown>;
  const ill: string[] = [];
  if (a.told_high_bp === "yes") ill.push("hypertension");
  if (a.diabetes_dx === "yes") ill.push("diabetes");
  const kidney = Array.isArray(a.kidney_conditions) ? a.kidney_conditions : [];
  if (kidney.includes("heart_failure")) ill.push("heart_failure");
  if (kidney.includes("ckd")) ill.push("kidney");
  const w = Number(a.weight);
  return { mode: adult.mode === "link" ? undefined : adult.mode, weight: Number.isFinite(w) && w > 0 ? w : undefined, illnesses: ill };
}
