/**
 * The safety checks every suggested medicine must pass before it reaches a patient. Pure code, so it
 * can be tested, and strict on purpose: when something needed isn't known, the medicine is left out
 * and the patient is told to ask a pharmacist. The AI picks a medicine; this decides if it's shown.
 */
import { CONDITIONS, FORMULARY, MED_BY_SLUG, MED_CLASSES, type Condition, type Med, type MedClass } from "./formulary";

/** What we know about the person a medicine is for. `null` means not known. */
export interface MedPatient {
  name: string | null;
  ageMonths: number | null;
  sex: "male" | "female" | null;
  pregnant: "yes" | "no" | "maybe" | null;
  breastfeeding: boolean | null;
  allergies: string[];
  /** They said they have no known allergies. */
  noAllergies: boolean;
  conditions: Condition[];
  /** They told us their long-term conditions (or that they have none). */
  conditionsKnown: boolean;
  medicines: string[];
  /** They told us what they take (or that they take nothing). */
  medicinesKnown: boolean;
}

/** Words in a medicine's name that tell us what kind it is. Lower case; matched inside the name. */
const KINDS: [MedClass, string[]][] = [
  ["blood_thinner", ["warfarin", "rivaroxaban", "xarelto", "apixaban", "eliquis", "dabigatran", "heparin", "enoxaparin", "acenocoumarol", "blood thinner"]],
  ["clopidogrel", ["clopidogrel", "plavix", "prasugrel", "ticagrelor"]],
  ["aspirin", ["aspirin", "acetylsalicylic", "cardiprin", "ecotrin", "cafenol"]],
  ["nsaid", ["ibuprofen", "brufen", "nurofen", "diclofenac", "voltaren", "cataflam", "naproxen", "piroxicam", "feldene", "ketoprofen", "meloxicam", "celecoxib", "indomethacin", "mefenamic", "ponstan", "aceclofenac", "etoricoxib", "felvin", "anti-inflammatory"]],
  ["steroid", ["prednisolone", "prednisone", "dexamethasone", "hydrocortisone tablet", "methylprednisolone", "betamethasone tablet"]],
  ["ssri", ["fluoxetine", "prozac", "sertraline", "zoloft", "citalopram", "escitalopram", "paroxetine", "fluvoxamine", "venlafaxine", "duloxetine"]],
  ["maoi", ["phenelzine", "tranylcypromine", "moclobemide", "selegiline"]],
  ["lithium", ["lithium"]],
  ["methotrexate", ["methotrexate"]],
  ["bp_ace_arb", ["lisinopril", "ramipril", "enalapril", "captopril", "perindopril", "losartan", "valsartan", "telmisartan", "candesartan", "irbesartan", "olmesartan"]],
  ["diuretic", ["furosemide", "lasix", "hydrochlorothiazide", "bendroflumethiazide", "indapamide", "spironolactone", "moduretic", "amiloride", "chlorthalidone", "torsemide"]],
  ["sedative", ["diazepam", "valium", "lorazepam", "alprazolam", "bromazepam", "lexotan", "clonazepam", "nitrazepam", "zolpidem", "tramadol", "codeine", "morphine", "pethidine", "pentazocine", "amitriptyline", "promethazine", "phenergan", "chlorpromazine", "olanzapine", "quetiapine", "haloperidol", "chlorphenamine", "piriton"]],
  ["antihistamine", ["loratadine", "cetirizine", "zyrtec", "fexofenadine", "chlorphenamine", "chlorpheniramine", "piriton", "promethazine", "phenergan", "desloratadine", "levocetirizine", "cyproheptadine", "periactin", "procold", "coldcap", "flu-gone", "flugone"]],
  ["binds_antacid", ["ciprofloxacin", "levofloxacin", "ofloxacin", "norfloxacin", "doxycycline", "tetracycline", "ferrous", "iron", "levothyroxine", "thyroxine", "ketoconazole", "itraconazole"]],
  ["paracetamol", ["paracetamol", "acetaminophen", "panadol", "tylenol", "boska", "procold", "coldcap", "flu-gone", "flugone"]],
  ["ppi", ["omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole", "nexium", "losec"]],
  ["antimalarial", ["artemether", "lumefantrine", "coartem", "lonart", "artesunate", "amodiaquine", "camosunate", "dihydroartemisinin", "p-alaxin", "piperaquine", "quinine", "chloroquine", "sulfadoxine", "fansidar", "mefloquine", "proguanil"]],
  ["antiepileptic", ["carbamazepine", "tegretol", "phenytoin", "epilim", "valproate", "sodium valproate", "lamotrigine", "levetiracetam", "keppra", "phenobarbital", "phenobarbitone"]],
  ["folic_high", ["folic acid 5", "folic acid 5mg", "folic 5mg"]],
];

/** Medicines we know are harmless to the checks above (vitamins and the like), so they don't count as "unknown". */
const HARMLESS = ["vitamin", "multivit", "folic acid", "folic", "calcium", "omega", "fish oil", "zinc", "ors", "oral rehydration", "vitamin c", "b complex", "bcomplex", "glucosamine", "ascorbic", "metformin", "amlodipine", "nifedipine", "atorvastatin", "simvastatin", "rosuvastatin", "insulin", "glibenclamide", "gliclazide", "glimepiride", "salbutamol", "ventolin", "inhaler", "hydroxyurea", "proguanil", "contraceptive", "family planning pill", "condom"];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** What kinds a medicine name is. Exported for tests. */
export function classify(name: string): MedClass[] {
  const n = norm(name);
  const out = new Set<MedClass>();
  for (const [k, words] of KINDS) if (words.some((w) => n.includes(w))) out.add(k);
  // "Folic acid 5 mg" is high dose; other folic acid isn't.
  if (/folic/.test(n) && /\b5\s?mg\b/.test(n)) out.add("folic_high");
  return [...out];
}

/** A medicine name we can't place, so its effects on what we suggest can't be checked. */
export function unknownMedicine(name: string): boolean {
  const n = norm(name);
  if (!n) return false;
  return !classify(n).length && !HARMLESS.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(n)) && !FORMULARY.some((m) => n.includes(m.ingredient) || n.includes(m.slug));
}

export const ageYears = (p: Pick<MedPatient, "ageMonths">) => (p.ageMonths == null ? null : Math.floor(p.ageMonths / 12));

/** Pregnancy only applies to women of childbearing age (a child, a man or an older woman cannot be pregnant). */
export const canBePregnant = (p: Pick<MedPatient, "sex" | "ageMonths">) => p.sex === "female" && p.ageMonths != null && p.ageMonths >= 10 * 12 && p.ageMonths < 56 * 12;

export interface MedCheck {
  slug: string;
  ok: boolean;
  /** The dose for their age (only when ok). */
  dose?: string;
  /** Why it was left out, in plain words. */
  why: string[];
  /** Warnings to show with it. */
  warn: string[];
}

/** Can this person take this medicine? Every check must pass; anything we don't know is a no. */
export function checkMed(med: Med, p: MedPatient, alsoSuggested: Med[] = []): MedCheck {
  const why: string[] = [], warn: string[] = [];
  const who = p.name ? p.name : "them";

  // Age: we must know it, and there must be a dose for it.
  const band = p.ageMonths == null ? undefined : med.doses.find((d) => p.ageMonths! >= d.from && (d.to == null || p.ageMonths! < d.to));
  if (p.ageMonths == null) why.push("Their age wasn't confirmed.");
  else if (!band) why.push(`It isn't suggested for someone ${p.ageMonths < 24 ? `${p.ageMonths} months` : `${Math.floor(p.ageMonths / 12)} years`} old without a pharmacist or doctor.`);

  if (med.womenOnly && p.sex !== "female") why.push("It is only for women.");

  // Pregnancy and breastfeeding: only asked of women who could be pregnant.
  if (canBePregnant(p)) {
    if (med.pregnancy === "avoid") {
      if (p.pregnant === "yes") why.push("It isn't suggested in pregnancy.");
      else if (p.pregnant === "maybe") why.push("She might be pregnant, and it isn't suggested in pregnancy.");
      else if (p.pregnant == null) why.push("We need to know she isn't pregnant first.");
    }
    if (med.breastfeeding === "avoid") {
      if (p.breastfeeding === true) why.push("It isn't suggested when breastfeeding.");
      else if (p.breastfeeding == null) why.push("We need to know if she is breastfeeding first.");
    }
  }

  // Allergies: must be asked. Anything that sounds like this medicine or its kind is a no.
  const allergies = p.allergies.map(norm).filter(Boolean);
  if (!allergies.length && !p.noAllergies) why.push("Allergies weren't checked.");
  const hit = allergies.find((a) => med.allergyWords.some((w) => a.includes(w) || w.includes(a)) || a.includes(med.ingredient));
  if (hit) why.push(`${p.name ? `${p.name} is` : "They are"} allergic to ${hit}.`);

  // Long-term conditions.
  if (med.avoidIf.length) {
    if (!p.conditionsKnown) why.push("Long-term conditions weren't checked.");
    const bad = med.avoidIf.filter((c) => p.conditions.includes(c));
    if (bad.length) why.push(`Not safe with ${bad.map((c) => CONDITIONS[c].toLowerCase()).join(" or ")}.`);
  }

  // What they already take.
  const theirKinds = new Set(p.medicines.flatMap(classify));
  const unknown = p.medicines.filter(unknownMedicine);
  if (med.avoidWith.length) {
    if (!p.medicinesKnown) why.push("We need to know what medicines they already take.");
    else if (unknown.length) why.push(`We can't check it with ${unknown.slice(0, 2).join(" and ")}. Ask a pharmacist.`);
    const clash = med.avoidWith.filter((k) => theirKinds.has(k));
    if (clash.length) why.push(`Not safe with ${clash.map((k) => MED_CLASSES[k]).join(" or ")}, which ${who === "them" ? "they take" : `${who} takes`}.`);
  }
  if (med.classes.some((k) => theirKinds.has(k)) || p.medicines.some((m) => norm(m).includes(med.ingredient))) {
    if (!why.some((w) => w.startsWith("Not safe with"))) why.push(`${who === "them" ? "They already take" : `${who} already takes`} something with the same medicine in it.`);
  }
  for (const [k, text] of Object.entries(med.warnWith ?? {})) if (theirKinds.has(k as MedClass)) warn.push(text);

  // Two of the same thing in one plan.
  const twin = alsoSuggested.find((o) => o.slug !== med.slug && (o.ingredient === med.ingredient || o.classes.some((k) => med.classes.includes(k) && k !== "sedative")));
  if (twin) why.push(`It does the same job as ${twin.name}, which is already in this plan.`);

  return why.length ? { slug: med.slug, ok: false, why: [...new Set(why)], warn: [] } : { slug: med.slug, ok: true, dose: band!.text, why: [], warn };
}

export interface PlanItem { slug: string; name: string; brands: string[]; use: string; reason: string; dose: string; days: number; notIf: string[]; sideEffects: string[]; seeDoctor: string; warn: string[]; note?: string }
export interface LeftOut { slug: string; name: string; why: string[] }
export interface MedPlan { items: PlanItem[]; left_out: LeftOut[]; review: string[]; checked: string[] }

/**
 * Turn Dr. Pove's picks into a plan: each pick is checked in order against the person and against
 * the picks already in the plan. Unknown or switched-off medicines are dropped.
 */
export function buildPlan(picks: { slug: string; reason: string }[], p: MedPatient, opts: { off?: string[]; notes?: Record<string, string> } = {}): MedPlan {
  const items: PlanItem[] = [], left: LeftOut[] = [], taken: Med[] = [];
  const seen = new Set<string>();
  for (const pick of picks.slice(0, 6)) {
    const med = MED_BY_SLUG.get(pick.slug);
    if (!med || seen.has(med.slug)) continue;
    seen.add(med.slug);
    if (opts.off?.includes(med.slug)) { left.push({ slug: med.slug, name: med.name, why: ["Poveon isn't suggesting this medicine right now."] }); continue; }
    const c = checkMed(med, p, taken);
    if (!c.ok) { left.push({ slug: med.slug, name: med.name, why: c.why }); continue; }
    taken.push(med);
    items.push({
      slug: med.slug, name: med.name, brands: med.brands, use: med.use, reason: pick.reason.trim().slice(0, 200) || med.use,
      dose: c.dose!, days: med.maxDays, notIf: med.notIf, sideEffects: med.sideEffects, seeDoctor: med.seeDoctor, warn: c.warn,
      ...(opts.notes?.[med.slug] ? { note: opts.notes[med.slug] } : {}),
    });
  }
  return { items, left_out: left, review: reviewMedicines(p), checked: checkedLines(p) };
}

/** What was checked, in plain words, so a pharmacist can see it at a glance. */
export function checkedLines(p: MedPatient): string[] {
  const out: string[] = [];
  const y = ageYears(p);
  out.push(p.ageMonths == null ? "Age: not confirmed" : `Age: ${p.ageMonths < 24 ? `${p.ageMonths} months` : `${y} years`}`);
  if (p.sex) out.push(`Sex: ${p.sex}`);
  if (canBePregnant(p)) {
    out.push(`Pregnant: ${p.pregnant === "yes" ? "yes" : p.pregnant === "no" ? "no" : p.pregnant === "maybe" ? "maybe" : "not confirmed"}`);
    out.push(`Breastfeeding: ${p.breastfeeding === true ? "yes" : p.breastfeeding === false ? "no" : "not confirmed"}`);
  }
  out.push(p.allergies.length ? `Allergies: ${p.allergies.join(", ")}` : p.noAllergies ? "Allergies: none known" : "Allergies: not confirmed");
  out.push(p.conditions.length ? `Conditions: ${p.conditions.map((c) => CONDITIONS[c]).join(", ")}` : p.conditionsKnown ? "Long-term conditions: none" : "Long-term conditions: not confirmed");
  out.push(p.medicines.length ? `Takes: ${p.medicines.join(", ")}` : p.medicinesKnown ? "Other medicines: none" : "Other medicines: not confirmed");
  return out;
}

/**
 * A basic medicine review of what they already take: doubled-up medicines and well-known clashes with
 * their conditions. Never says to stop anything; always points to a pharmacist or doctor.
 */
export function reviewMedicines(p: Pick<MedPatient, "medicines" | "conditions" | "sex" | "ageMonths" | "pregnant">): string[] {
  const out: string[] = [];
  const by = new Map<MedClass, string[]>();
  for (const m of p.medicines) for (const k of classify(m)) by.set(k, [...(by.get(k) ?? []), m]);
  const has = (k: MedClass) => (by.get(k)?.length ?? 0) > 0;
  const list = (k: MedClass) => by.get(k)!.join(" and ");
  const ask = "Ask your pharmacist or doctor before changing anything.";
  if ((by.get("nsaid")?.length ?? 0) > 1) out.push(`${list("nsaid")} are both anti-inflammatory painkillers. Taking two together raises the risk of stomach bleeding. ${ask}`);
  if ((by.get("paracetamol")?.length ?? 0) > 1) out.push(`${list("paracetamol")} may both contain paracetamol. Too much paracetamol harms the liver. ${ask}`);
  if (has("nsaid") && (has("blood_thinner") || has("aspirin") || has("clopidogrel"))) out.push(`${list("nsaid")} with ${[...(by.get("blood_thinner") ?? []), ...(by.get("aspirin") ?? []), ...(by.get("clopidogrel") ?? [])].join(" and ")} raises the risk of bleeding. ${ask}`);
  if (has("nsaid") && p.conditions.includes("ulcer")) out.push(`${list("nsaid")} can make a stomach ulcer bleed. ${ask}`);
  if (has("nsaid") && p.conditions.includes("kidney")) out.push(`${list("nsaid")} can harm the kidneys, and you have kidney disease. ${ask}`);
  if (has("nsaid") && (has("bp_ace_arb") || has("diuretic"))) out.push(`${list("nsaid")} with a blood pressure medicine or water tablet can strain the kidneys and raise blood pressure. ${ask}`);
  if (has("nsaid") && has("ssri")) out.push(`${list("nsaid")} with ${list("ssri")} raises the risk of stomach bleeding. ${ask}`);
  if ((by.get("sedative")?.length ?? 0) > 1) out.push(`${list("sedative")} can each make you sleepy; together they can slow breathing, especially with alcohol. ${ask}`);
  if (has("steroid") && has("nsaid")) out.push(`${list("steroid")} with ${list("nsaid")} raises the risk of stomach ulcers. ${ask}`);
  if (has("antihistamine") && (by.get("antihistamine")?.length ?? 0) > 1) out.push(`${list("antihistamine")} are both allergy medicines; one is usually enough. ${ask}`);
  if (p.pregnant === "yes" && has("nsaid")) out.push(`Anti-inflammatory painkillers like ${list("nsaid")} are usually avoided in pregnancy. ${ask}`);
  const unknown = p.medicines.filter(unknownMedicine);
  if (unknown.length) out.push(`We couldn't check ${unknown.slice(0, 3).join(", ")}. Show your pharmacist everything you take, including herbal remedies.`);
  return out;
}

/* ---------------------------------------------------------------- From what Dr. Pove heard */

/** What Dr. Pove heard on the call about the person the medicines are for. */
export interface HeardFacts {
  for_person: string;
  age_years: number; // -1 not said
  age_months: number; // for babies under 2; -1 not said
  sex: "male" | "female" | "unknown";
  pregnant: "yes" | "no" | "maybe" | "not_asked";
  breastfeeding: "yes" | "no" | "not_asked";
  allergies: string[];
  no_allergies: boolean;
  conditions: string[];
  no_conditions: boolean;
  medicines: string[];
  no_medicines: boolean;
}

const cleanList = (x: unknown, max = 12) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string").map((s) => s.replace(/\s+/g, " ").trim().slice(0, 60)).filter((s) => s.length > 1 && !/^(none|no|nil|n\/a)$/i.test(s)).slice(0, max) : []);
export const cleanConditions = (x: unknown): Condition[] => (Array.isArray(x) ? [...new Set(x.filter((c): c is Condition => typeof c === "string" && c in CONDITIONS))] : []);

/** What we have on file for the person (the patient's own health details, or a family member's age and sex). */
export interface OnFile {
  name: string | null;
  ageMonths: number | null;
  sex: "male" | "female" | null;
  pregnant?: "yes" | "no" | "maybe" | null;
  breastfeeding?: boolean | null;
  allergies?: string[];
  noAllergies?: boolean;
  conditions?: Condition[];
  noConditions?: boolean;
  medicines?: string[];
  noMedicines?: boolean;
}

/**
 * Put together what was said on the call with what's on file. What's said on the call wins for
 * pregnancy, age and sex; allergies, conditions and medicines are added together (never removed).
 */
export function mergeFacts(h: Partial<HeardFacts> | null | undefined, f: OnFile): MedPatient {
  const heardAge = Number.isInteger(h?.age_months) && h!.age_months! >= 0 && h!.age_months! < 24 ? h!.age_months! : Number.isInteger(h?.age_years) && h!.age_years! >= 0 && h!.age_years! <= 110 ? h!.age_years! * 12 : null;
  const sex = h?.sex === "male" || h?.sex === "female" ? h.sex : f.sex;
  const allergies = [...new Set([...(f.allergies ?? []), ...cleanList(h?.allergies)].map((a) => a.toLowerCase()))];
  const conditions = [...new Set([...(f.conditions ?? []), ...cleanConditions(h?.conditions)])];
  const medicines = [...new Set([...(f.medicines ?? []), ...cleanList(h?.medicines)])];
  const pregnant = h?.pregnant === "yes" || h?.pregnant === "no" || h?.pregnant === "maybe" ? h.pregnant : (f.pregnant ?? null);
  const breastfeeding = h?.breastfeeding === "yes" ? true : h?.breastfeeding === "no" ? false : (f.breastfeeding ?? null);
  return {
    name: f.name, ageMonths: f.ageMonths ?? heardAge, sex, pregnant, breastfeeding,
    allergies, noAllergies: !!(h?.no_allergies || f.noAllergies),
    conditions, conditionsKnown: !!(h?.no_conditions || f.noConditions || conditions.length),
    medicines, medicinesKnown: !!(h?.no_medicines || f.noMedicines || medicines.length),
  };
}
