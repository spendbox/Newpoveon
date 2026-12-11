/**
 * Common Nigerian lab tests, the usual adult ranges and what each result means.
 * Sources: ADA Standards of Care 2025 (glucose, HbA1c); NCEP ATP III / ESC 2019 (lipids);
 * KDIGO 2024 (eGFR); WHO 2024 (haemoglobin); typical laboratory reference ranges for the rest.
 * Values are stored in the first unit; other units are converted.
 */
import type { Sex } from "@/lib/scoring/who-cvd";

export type LabStatus = "good" | "check" | "act";
export interface LabTest {
  id: string; name: string; short: string; why: string;
  units: { unit: string; factor: number }[]; // value_in_first_unit = value * factor
  judge: (v: number, sex: Sex) => { status: LabStatus; word: string; meaning: string; next: string };
}

const g = (word: string, meaning: string, next = "Nothing to do. Check again in a year."): ReturnType<LabTest["judge"]> => ({ status: "good", word, meaning, next });
const c = (word: string, meaning: string, next: string): ReturnType<LabTest["judge"]> => ({ status: "check", word, meaning, next });
const a = (word: string, meaning: string, next: string): ReturnType<LabTest["judge"]> => ({ status: "act", word, meaning, next });

const GLU = [{ unit: "mg/dL", factor: 1 }, { unit: "mmol/L", factor: 18 }];
const CHOL = [{ unit: "mg/dL", factor: 1 }, { unit: "mmol/L", factor: 38.67 }];

export const LABS: LabTest[] = [
  { id: "fbs", name: "Fasting blood sugar", short: "FBS", why: "Sugar in your blood after 8 hours without food.", units: GLU,
    judge: (v) => v < 70 ? c("Low", "Your sugar is below normal.", "Eat something sweet now if you feel shaky. If it happens often, see a doctor.")
      : v < 100 ? g("Normal", "Your body handles sugar well.")
      : v < 126 ? c("Prediabetes", "Higher than normal, but not diabetes yet. This can be reversed.", "Cut sugary drinks and white starch, walk 30 minutes a day, and recheck in 3 to 6 months.")
      : a("Diabetes range", "This is in the diabetes range. One test isn't enough to be sure.", "See a doctor soon for a second test (HbA1c or repeat fasting sugar).") },
  { id: "rbs", name: "Random blood sugar", short: "RBS", why: "Sugar in your blood at any time of day.", units: GLU,
    judge: (v) => v < 70 ? c("Low", "Your sugar is below normal.", "Eat something now if you feel shaky.")
      : v < 140 ? g("Normal", "A normal reading for any time of day.")
      : v < 200 ? c("Raised", "Higher than ideal, especially if you ate a while ago.", "Do a fasting sugar or HbA1c test to be sure.")
      : a("Very high", "At this level, diabetes is likely, especially with thirst or passing urine a lot.", "See a doctor this week.") },
  { id: "hba1c", name: "HbA1c", short: "HbA1c", why: "Your average blood sugar over the last 3 months.", units: [{ unit: "%", factor: 1 }],
    judge: (v) => v < 5.7 ? g("Normal", "Your sugar has been normal for months.")
      : v < 6.5 ? c("Prediabetes", "Your sugar has been a bit high for months. It can come back down.", "Less sugar and white starch, more walking, and recheck in 6 months.")
      : a("Diabetes range", "Your sugar has been in the diabetes range for months.", "See a doctor soon to confirm and start a plan.") },
  { id: "chol", name: "Total cholesterol", short: "Chol", why: "All the fat-like cholesterol in your blood.", units: CHOL,
    judge: (v) => v < 200 ? g("Healthy", "Your total cholesterol is in the healthy range.", "Check again in 5 years, or sooner with other risks.")
      : v < 240 ? c("Borderline high", "A bit high. Look at your LDL and HDL too.", "Less fried food and fatty meat, more beans, oats and vegetables. Recheck in 6 to 12 months.")
      : a("High", "High cholesterol raises your risk of heart attack and stroke.", "See a doctor. You may need medicine as well as food changes.") },
  { id: "ldl", name: "LDL ('bad') cholesterol", short: "LDL", why: "The cholesterol that clogs blood vessels.", units: CHOL,
    judge: (v) => v < 100 ? g("Optimal", "Low LDL protects your heart.", "Check again in 5 years.")
      : v < 130 ? g("Near optimal", "Fine for most people.", "Keep eating well. If you have diabetes or heart disease, ask a doctor about your target.")
      : v < 160 ? c("Borderline high", "A bit high.", "Cut fried food and fatty meat. Recheck in 6 to 12 months.")
      : a("High", "High LDL builds up in your arteries.", "See a doctor about treatment.") },
  { id: "hdl", name: "HDL ('good') cholesterol", short: "HDL", why: "The cholesterol that clears fat away. Higher is better.", units: CHOL,
    judge: (v, s) => v < (s === "male" ? 40 : 50) ? c("Low", "Low HDL means less protection for your heart.", "Regular exercise, stopping smoking and healthy oils raise it.")
      : v >= 60 ? g("Protective", "High HDL protects your heart.") : g("Normal", "Your HDL is fine.") },
  { id: "tg", name: "Triglycerides", short: "TG", why: "Fat from food, sugar and alcohol in your blood.", units: [{ unit: "mg/dL", factor: 1 }, { unit: "mmol/L", factor: 88.57 }],
    judge: (v) => v < 150 ? g("Normal", "Your blood fats are normal.")
      : v < 200 ? c("Borderline high", "A bit high, often from sugar, white starch and alcohol.", "Cut sugary drinks and alcohol. Recheck in 6 months.")
      : a("High", "High triglycerides raise heart risk.", "See a doctor, and cut sugar, starch and alcohol.") },
  { id: "creat", name: "Creatinine", short: "Creat", why: "A waste product your kidneys clear. High means kidneys may be struggling.", units: [{ unit: "mg/dL", factor: 1 }, { unit: "µmol/L", factor: 1 / 88.4 }],
    judge: (v, s) => v > (s === "male" ? 1.3 : 1.1) ? a("High", "Your kidneys may not be clearing waste well.", "See a doctor. Ask for your eGFR and a urine test.")
      : v < 0.5 ? c("Low", "Usually not a worry; often seen with low muscle mass.", "Mention it at your next check-up.") : g("Normal", "Your kidneys are clearing waste well.") },
  { id: "egfr", name: "eGFR (kidney filter rate)", short: "eGFR", why: "How well your kidneys filter blood. Higher is better.", units: [{ unit: "mL/min", factor: 1 }],
    judge: (v) => v >= 90 ? g("Normal", "Your kidneys are filtering well.")
      : v >= 60 ? c("Mildly reduced", "A little lower than ideal. Common with age.", "Keep blood pressure and sugar controlled. Recheck in a year.")
      : v >= 30 ? a("Reduced", "Your kidneys are working below normal.", "See a doctor. Avoid painkillers like ibuprofen and diclofenac.")
      : a("Severely reduced", "Your kidneys are working much below normal.", "See a doctor this week.") },
  { id: "uric", name: "Uric acid", short: "Uric", why: "High levels can cause gout.", units: [{ unit: "mg/dL", factor: 1 }, { unit: "µmol/L", factor: 1 / 59.48 }],
    judge: (v, s) => v > (s === "male" ? 7 : 6) ? c("High", "High uric acid can cause gout and kidney stones.", "Drink more water, less alcohol (especially beer), less red meat and offal.") : g("Normal", "Your uric acid is normal.") },
  { id: "hb", name: "Haemoglobin", short: "Hb", why: "Carries oxygen in your blood. Low means anaemia.", units: [{ unit: "g/dL", factor: 1 }, { unit: "g/L", factor: 0.1 }],
    judge: (v, s) => v < (s === "male" ? 13 : 12) ? (v < 8 ? a("Very low", "Severe anaemia. You may feel tired, dizzy or breathless.", "See a doctor soon.") : c("Low", "Mild anaemia. Often from low iron, malaria or heavy periods.", "Eat iron-rich foods (ugwu, beans, liver), treat malaria, and see a doctor if you feel tired."))
      : v > (s === "male" ? 17.5 : 15.5) ? c("High", "Higher than normal. Can happen with smoking or dehydration.", "Mention it to a doctor.") : g("Normal", "Your blood carries oxygen well.") },
  { id: "alt", name: "ALT (liver)", short: "ALT", why: "A liver enzyme. High can mean the liver is irritated.", units: [{ unit: "U/L", factor: 1 }],
    judge: (v) => v <= 40 ? g("Normal", "Your liver test is normal.") : v <= 120 ? c("Raised", "A little high. Common causes: fatty liver, alcohol, some medicines or herbal mixtures.", "Cut alcohol and herbal mixtures, and recheck in 3 months.") : a("High", "Your liver is irritated.", "See a doctor soon.") },
  { id: "psa", name: "PSA (prostate)", short: "PSA", why: "A protein from the prostate. Used to look for prostate problems.", units: [{ unit: "ng/mL", factor: 1 }],
    judge: (v) => v < 4 ? g("Normal", "In the usual range.", "Ask a doctor how often to recheck, especially if you're over 50 or prostate cancer runs in your family.") : a("Raised", "Can be from an enlarged prostate, infection or, sometimes, cancer.", "See a doctor. A raised PSA needs a proper check, not panic.") },
  { id: "tsh", name: "TSH (thyroid)", short: "TSH", why: "Controls your thyroid, which sets your body's speed.", units: [{ unit: "mIU/L", factor: 1 }],
    judge: (v) => v < 0.4 ? c("Low", "Your thyroid may be overactive.", "See a doctor, especially if you have a fast heartbeat or weight loss.") : v > 4.5 ? c("High", "Your thyroid may be underactive.", "See a doctor, especially if you feel tired, cold or are gaining weight.") : g("Normal", "Your thyroid is working normally.") },
];

export const labById = (id: string) => LABS.find((l) => l.id === id);

/** Value in the test's first unit. */
export function toBase(test: LabTest, value: number, unit: string) {
  const u = test.units.find((x) => x.unit.toLowerCase() === unit.toLowerCase()) ?? test.units[0];
  return value * u.factor;
}
