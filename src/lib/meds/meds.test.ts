import { describe, expect, it } from "vitest";
import { cycleView } from "./cycle";
import { FORMULARY, formularyText, MED_BY_SLUG } from "./formulary";
import { buildPlan, canBePregnant, checkMed, classify, mergeFacts, reviewMedicines, unknownMedicine, type MedPatient } from "./safety";

const adult: MedPatient = {
  name: null, ageMonths: 34 * 12, sex: "male", pregnant: null, breastfeeding: null,
  allergies: [], noAllergies: true, conditions: [], conditionsKnown: true, medicines: [], medicinesKnown: true,
};
const med = (s: string) => MED_BY_SLUG.get(s)!;

describe("medicine list", () => {
  it("every medicine has doses, a time limit and when to see a doctor", () => {
    for (const m of FORMULARY) {
      expect(m.doses.length, m.slug).toBeGreaterThan(0);
      expect(m.maxDays, m.slug).toBeGreaterThan(0);
      expect(m.seeDoctor.length, m.slug).toBeGreaterThan(10);
      for (const d of m.doses) expect(d.to == null || d.to > d.from, m.slug).toBe(true);
    }
  });
  it("never lists prescription-only medicines", () => {
    const text = formularyText().toLowerCase();
    for (const w of ["amoxicillin", "codeine", "tramadol", "coartem", "artemether", "prednisolone", "ciprofloxacin", "diclofenac"]) expect(text.includes(`${w} (`)).toBe(false);
  });
  it("leaves out switched-off medicines and adds pharmacist notes", () => {
    const t = formularyText({ off: ["ibuprofen"], notes: { paracetamol: "Prefer tablets for adults." }, rules: "Never suggest more than two medicines." });
    expect(t).not.toContain("ibuprofen:");
    expect(t).toContain("Prefer tablets for adults.");
    expect(t).toContain("Never suggest more than two medicines.");
  });
});

describe("safety checks", () => {
  it("passes a healthy adult and gives the dose from the list", () => {
    const c = checkMed(med("paracetamol"), adult);
    expect(c.ok).toBe(true);
    expect(c.dose).toContain("500 mg to 1 g");
  });
  it("never gives an anti-inflammatory to someone with a stomach ulcer", () => {
    const c = checkMed(med("ibuprofen"), { ...adult, conditions: ["ulcer"] });
    expect(c.ok).toBe(false);
    expect(c.why.join(" ")).toMatch(/ulcer/i);
  });
  it("blocks ibuprofen with a blood thinner, and with a known NSAID allergy", () => {
    expect(checkMed(med("ibuprofen"), { ...adult, medicines: ["Warfarin 5mg"] }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...adult, noAllergies: false, allergies: ["aspirin"] }).ok).toBe(false);
  });
  it("is strict when something isn't known", () => {
    expect(checkMed(med("paracetamol"), { ...adult, ageMonths: null }).ok).toBe(false);
    expect(checkMed(med("paracetamol"), { ...adult, noAllergies: false }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...adult, conditionsKnown: false }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...adult, medicinesKnown: false }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...adult, medicines: ["Some herbal mixture"] }).why.join(" ")).toMatch(/can't check/);
  });
  it("asks about pregnancy only for women who could be pregnant", () => {
    const woman = { ...adult, sex: "female" as const };
    expect(canBePregnant(woman)).toBe(true);
    expect(canBePregnant({ ...woman, ageMonths: 7 * 12 })).toBe(false); // a child cannot be pregnant
    expect(canBePregnant({ ...woman, ageMonths: 70 * 12 })).toBe(false);
    expect(canBePregnant(adult)).toBe(false); // a man
    expect(checkMed(med("ibuprofen"), woman).why.join(" ")).toMatch(/isn't pregnant/);
    expect(checkMed(med("ibuprofen"), { ...woman, pregnant: "yes" }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...woman, pregnant: "maybe" }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...woman, pregnant: "no", breastfeeding: false }).ok).toBe(true);
    expect(checkMed(med("paracetamol"), { ...woman, pregnant: "yes" }).ok).toBe(true);
    // A girl of 7 needs no pregnancy question for ibuprofen.
    expect(checkMed(med("ibuprofen"), { ...woman, ageMonths: 7 * 12 }).ok).toBe(true);
  });
  it("uses the right child dose, and nothing for babies too young", () => {
    expect(checkMed(med("paracetamol"), { ...adult, ageMonths: 30 }).dose).toContain("180 mg");
    expect(checkMed(med("paracetamol"), { ...adult, ageMonths: 2 }).ok).toBe(false);
    expect(checkMed(med("ibuprofen"), { ...adult, ageMonths: 4 }).ok).toBe(false);
    expect(checkMed(med("loperamide"), { ...adult, ageMonths: 10 * 12 }).ok).toBe(false);
    expect(checkMed(med("zinc"), { ...adult, ageMonths: 18 }).dose).toContain("20 mg");
  });
  it("won't put two of the same kind in one plan, or double up on paracetamol", () => {
    const plan = buildPlan([{ slug: "loratadine", reason: "" }, { slug: "chlorphenamine", reason: "" }], adult);
    expect(plan.items.map((i) => i.slug)).toEqual(["loratadine"]);
    expect(plan.left_out[0].why.join(" ")).toMatch(/same job/);
    expect(checkMed(med("paracetamol"), { ...adult, medicines: ["Panadol Extra"] }).ok).toBe(false);
  });
  it("drops switched-off and unknown medicines", () => {
    const plan = buildPlan([{ slug: "ibuprofen", reason: "" }, { slug: "amoxicillin", reason: "" }], adult, { off: ["ibuprofen"] });
    expect(plan.items).toEqual([]);
    expect(plan.left_out.map((l) => l.slug)).toEqual(["ibuprofen"]);
  });
  it("folic acid is for women only, and not for those who need the higher dose", () => {
    expect(checkMed(med("folic-acid"), adult).ok).toBe(false);
    expect(checkMed(med("folic-acid"), { ...adult, sex: "female", pregnant: "yes", breastfeeding: false }).ok).toBe(true);
    expect(checkMed(med("folic-acid"), { ...adult, sex: "female", pregnant: "no", breastfeeding: false, conditions: ["sickle_cell"] }).ok).toBe(false);
  });
});

describe("medicine names and reviews", () => {
  it("recognises common medicines", () => {
    expect(classify("Diclofenac 50mg")).toContain("nsaid");
    expect(classify("Lisinopril")).toContain("bp_ace_arb");
    expect(classify("Coartem")).toContain("antimalarial");
    expect(unknownMedicine("Amlodipine 10mg")).toBe(false);
    expect(unknownMedicine("Agbo")).toBe(true);
  });
  it("spots doubled painkillers and clashes, and never says to stop", () => {
    const notes = reviewMedicines({ medicines: ["Ibuprofen", "Diclofenac", "Warfarin"], conditions: ["ulcer"], sex: "male", ageMonths: 600, pregnant: null });
    expect(notes.join(" ")).toMatch(/stomach bleeding/);
    expect(notes.join(" ")).toMatch(/ulcer/);
    for (const n of notes) expect(n).not.toMatch(/\bstop (taking|it)\b/i);
  });
  it("merges what was said with what's on file", () => {
    const p = mergeFacts({ allergies: ["Penicillin"], conditions: ["ulcer", "made-up"], pregnant: "no", no_medicines: true }, { name: null, ageMonths: 400, sex: "female", allergies: ["sulfa"], conditions: ["asthma"] });
    expect(p.allergies).toEqual(["sulfa", "penicillin"]);
    expect(p.conditions).toEqual(["asthma", "ulcer"]);
    expect(p.pregnant).toBe("no");
    expect(p.medicinesKnown).toBe(true);
    expect(p.noAllergies).toBe(false);
  });
});

describe("cycle tracker", () => {
  it("works out the cycle, ovulation and a missed period", () => {
    const v = cycleView([{ start: "2026-11-01", end: "2026-11-05" }, { start: "2026-10-04", end: null }, { start: "2026-09-06", end: null }], "2026-12-16")!;
    expect(v.avgLength).toBe(28);
    expect(v.nextPeriod).toBe("2026-11-29");
    expect(v.ovulation).toBe("2026-11-15");
    expect(v.lateBy).toBe(17);
    expect(v.missed).toBe(true);
    expect(v.periodLength).toBe(5);
  });
  it("assumes 28 days with one period, and flags irregular cycles", () => {
    expect(cycleView([{ start: "2026-12-10", end: null }], "2026-12-16")!.fromHistory).toBe(false);
    const v = cycleView([{ start: "2026-12-01", end: null }, { start: "2026-11-13", end: null }, { start: "2026-10-03", end: null }], "2026-12-05")!;
    expect(v.irregular).toBe(true);
    expect(cycleView([], "2026-12-16")).toBeNull();
  });
});
