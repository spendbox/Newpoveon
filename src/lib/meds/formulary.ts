/**
 * The medicines Dr. Pove may suggest: a short list of common over-the-counter (non-prescription)
 * medicines sold in Nigerian pharmacies. Pure data, shared by the browser and the server.
 *
 * Dr. Pove only ever picks from this list. The dose, how long to use it and who must not take it come
 * from here, never from the AI, and the safety checks in safety.ts run before anything is shown.
 * Doses follow standard references (BNF and BNF for Children, WHO guidance for diarrhoea). The admin
 * can switch any medicine off and add a pharmacist's note (Admin → Medicines). A licensed pharmacist
 * should review this list before launch.
 */

/** Long-term conditions that matter for these medicines. */
export const CONDITIONS = {
  ulcer: "Stomach ulcer, or bleeding from the stomach or gut",
  kidney: "Kidney disease",
  liver: "Liver disease",
  alcohol: "Drinks a lot of alcohol most days",
  heart_failure: "Heart failure",
  hypertension: "High blood pressure",
  asthma: "Asthma",
  bleeding: "A bleeding problem (bleeds or bruises easily)",
  glaucoma: "Glaucoma (raised eye pressure)",
  prostate: "Enlarged prostate, or trouble passing urine",
  epilepsy: "Epilepsy or seizures",
  diabetes: "Diabetes",
  sickle_cell: "Sickle cell disease",
  g6pd: "G6PD deficiency",
  myasthenia: "Myasthenia gravis",
} as const;
export type Condition = keyof typeof CONDITIONS;
export const CONDITION_KEYS = Object.keys(CONDITIONS) as Condition[];

/** Kinds of medicine someone may already take, found from the names they give (see classify in safety.ts). */
export const MED_CLASSES = {
  blood_thinner: "a blood thinner",
  aspirin: "aspirin",
  nsaid: "an anti-inflammatory painkiller (NSAID)",
  steroid: "steroid tablets",
  ssri: "an antidepressant",
  maoi: "an MAOI antidepressant",
  lithium: "lithium",
  methotrexate: "methotrexate",
  bp_ace_arb: "a blood pressure medicine (ACE inhibitor or ARB)",
  diuretic: "a water tablet (diuretic)",
  sedative: "a medicine that makes you sleepy",
  antihistamine: "an allergy medicine (antihistamine)",
  binds_antacid: "a medicine antacids stop working (some antibiotics, iron, thyroid tablets)",
  clopidogrel: "clopidogrel",
  paracetamol: "paracetamol",
  ppi: "a stomach acid tablet (like omeprazole)",
  antimalarial: "a malaria medicine",
  antiepileptic: "a medicine for seizures",
  folic_high: "high-dose folic acid (5 mg)",
} as const;
export type MedClass = keyof typeof MED_CLASSES;

export type Okay = "ok" | "avoid";

export interface DoseBand {
  /** From this age, in months (inclusive). */
  from: number;
  /** Up to this age, in months (exclusive). Missing means no upper limit. */
  to?: number;
  text: string;
}

export interface Med {
  slug: string;
  name: string;
  /** Common names it's sold under in Nigeria. */
  brands: string[];
  group: string;
  /** What it's for, in plain words. */
  use: string;
  /** The active ingredient, to catch taking the same thing twice. */
  ingredient: string;
  /** Its own kinds, to catch doubling up (two anti-inflammatories) and the patient's allergy to a kind. */
  classes: MedClass[];
  /** Doses by age. No band for the person's age means it isn't suggested for them. */
  doses: DoseBand[];
  /** Use for at most this many days without seeing a doctor or pharmacist. */
  maxDays: number;
  pregnancy: Okay;
  breastfeeding: Okay;
  /** Only for women (for example folic acid before and in early pregnancy). */
  womenOnly?: boolean;
  /** Not suggested to anyone with one of these. */
  avoidIf: Condition[];
  /** Not suggested to anyone already taking one of these. */
  avoidWith: MedClass[];
  /** Allowed, but with a warning line, for people taking one of these. */
  warnWith?: Partial<Record<MedClass, string>>;
  /** Words that, in someone's allergy list, mean they must not take it. */
  allergyWords: string[];
  /** Don't use it if any of these are true (Dr. Pove checks them on the call; shown on the plan). */
  notIf: string[];
  sideEffects: string[];
  /** When to stop and see a doctor. */
  seeDoctor: string;
}

const Y = 12; // months in a year

export const FORMULARY: Med[] = [
  {
    slug: "paracetamol", name: "Paracetamol", brands: ["Panadol", "Emzor Paracetamol", "Paracetamol syrup"], group: "Pain and fever",
    use: "Pain and fever", ingredient: "paracetamol", classes: ["paracetamol"],
    doses: [
      { from: 3, to: 6, text: "60 mg (2.5 ml of 120 mg/5 ml infant syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 6, to: 2 * Y, text: "120 mg (5 ml of 120 mg/5 ml infant syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 2 * Y, to: 4 * Y, text: "180 mg (7.5 ml of 120 mg/5 ml syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 4 * Y, to: 6 * Y, text: "240 mg (10 ml of 120 mg/5 ml syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 6 * Y, to: 8 * Y, text: "250 mg (5 ml of 250 mg/5 ml syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 8 * Y, to: 10 * Y, text: "375 mg (7.5 ml of 250 mg/5 ml syrup) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 10 * Y, to: 12 * Y, text: "500 mg (one 500 mg tablet) every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 12 * Y, to: 16 * Y, text: "500 mg to 750 mg every 4 to 6 hours. No more than 4 doses in 24 hours." },
      { from: 16 * Y, text: "500 mg to 1 g (1 or 2 tablets of 500 mg) every 4 to 6 hours. No more than 8 tablets (4 g) in 24 hours. Adults under 50 kg: 1 tablet at a time." },
    ],
    maxDays: 3, pregnancy: "ok", breastfeeding: "ok",
    avoidIf: ["liver", "alcohol"], avoidWith: [],
    warnWith: { blood_thinner: "You take a blood thinner: use paracetamol only now and then, and tell your doctor if you need it for more than a few days." },
    allergyWords: ["paracetamol", "acetaminophen", "panadol"],
    notIf: ["They already take another medicine with paracetamol in it (many cold and flu medicines have it)"],
    sideEffects: ["Rare at the right dose", "Too much can badly damage the liver, even if you feel fine"],
    seeDoctor: "See a doctor if the fever lasts more than 3 days, the pain is not better in 3 days, or they get worse. A baby under 3 months with a fever must see a doctor the same day.",
  },
  {
    slug: "ibuprofen", name: "Ibuprofen", brands: ["Nurofen", "Ibuprofen 200 mg or 400 mg", "Ibuprofen syrup"], group: "Pain and fever",
    use: "Pain, swelling and fever", ingredient: "ibuprofen", classes: ["nsaid"],
    doses: [
      { from: 6, to: 1 * Y, text: "50 mg (2.5 ml of 100 mg/5 ml syrup) 3 times a day, with food or milk." },
      { from: 1 * Y, to: 4 * Y, text: "100 mg (5 ml of 100 mg/5 ml syrup) 3 times a day, with food or milk." },
      { from: 4 * Y, to: 7 * Y, text: "150 mg (7.5 ml of 100 mg/5 ml syrup) 3 times a day, with food or milk." },
      { from: 7 * Y, to: 10 * Y, text: "200 mg (10 ml of 100 mg/5 ml syrup) 3 times a day, with food or milk." },
      { from: 10 * Y, to: 12 * Y, text: "300 mg (15 ml of 100 mg/5 ml syrup) 3 times a day, with food or milk." },
      { from: 12 * Y, to: 65 * Y, text: "200 mg to 400 mg 3 times a day, with or after food. No more than 1,200 mg in 24 hours." },
    ],
    maxDays: 3, pregnancy: "avoid", breastfeeding: "ok",
    avoidIf: ["ulcer", "kidney", "heart_failure", "hypertension", "asthma", "bleeding"],
    avoidWith: ["blood_thinner", "aspirin", "nsaid", "steroid", "ssri", "lithium", "methotrexate", "bp_ace_arb", "diuretic", "clopidogrel"],
    allergyWords: ["ibuprofen", "nsaid", "anti-inflammator", "aspirin", "diclofenac", "naproxen", "brufen", "nurofen"],
    notIf: ["They are vomiting, have diarrhoea or are not drinking (it can hurt the kidneys)", "The fever comes with bleeding, or a doctor thinks it could be Lassa fever or dengue"],
    sideEffects: ["Stomach upset or heartburn", "Rarely, bleeding from the stomach (black stools or vomiting blood: go to hospital)"],
    seeDoctor: "Stop and see a doctor if you get stomach pain, black stools, vomit blood, or wheezing. See a doctor if not better in 3 days.",
  },
  {
    slug: "ors", name: "Oral rehydration salts (ORS)", brands: ["ORS sachets (low-osmolarity, WHO formula)"], group: "Diarrhoea",
    use: "Replacing water and salts lost through diarrhoea or vomiting", ingredient: "oral rehydration salts", classes: [],
    doses: [
      { from: 0, to: 2 * Y, text: "50 to 100 ml (a quarter to half a cup) after each loose stool, given slowly with a spoon. Keep breastfeeding." },
      { from: 2 * Y, to: 10 * Y, text: "100 to 200 ml (half to one cup) after each loose stool, in small sips." },
      { from: 10 * Y, text: "As much as you want, and at least 200 ml (one cup) after each loose stool, in small sips." },
    ],
    maxDays: 7, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: [],
    notIf: ["Mix one sachet with exactly the amount of clean water on the packet. Never add sugar or more salt."],
    sideEffects: ["Mild vomiting at first: wait 10 minutes, then give it more slowly"],
    seeDoctor: "Go to a doctor the same day for blood in the stool, a baby under 6 months, signs of dehydration (very little urine, sunken eyes, very sleepy), or diarrhoea lasting more than 2 days in a child or 3 days in an adult.",
  },
  {
    slug: "zinc", name: "Zinc tablets (for children with diarrhoea)", brands: ["Zinc sulfate 20 mg dispersible tablets"], group: "Diarrhoea",
    use: "Helps a child's diarrhoea get better faster, given with ORS (WHO advice)", ingredient: "zinc", classes: [],
    doses: [
      { from: 0, to: 6, text: "10 mg (half a 20 mg tablet, dissolved in a spoon of breast milk or clean water) once a day for 10 to 14 days." },
      { from: 6, to: 5 * Y, text: "20 mg (one tablet, dissolved in a spoon of clean water) once a day for 10 to 14 days, even after the diarrhoea stops." },
    ],
    maxDays: 14, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: ["zinc"],
    notIf: [], sideEffects: ["Sometimes vomiting soon after a dose: give it again if within 30 minutes"],
    seeDoctor: "See a doctor the same day for blood in the stool, a baby under 6 months with diarrhoea, or signs of dehydration.",
  },
  {
    slug: "loratadine", name: "Loratadine", brands: ["Clarityn", "Loratadine 10 mg"], group: "Allergy",
    use: "Sneezing, runny nose, itchy eyes or itchy rash from allergies (does not usually cause sleepiness)", ingredient: "loratadine", classes: ["antihistamine"],
    doses: [
      { from: 2 * Y, to: 12 * Y, text: "5 mg (5 ml of 5 mg/5 ml syrup) once a day. Children over 30 kg: 10 mg once a day." },
      { from: 12 * Y, text: "10 mg (one tablet) once a day." },
    ],
    maxDays: 14, pregnancy: "avoid", breastfeeding: "ok",
    avoidIf: ["liver"], avoidWith: ["antihistamine"], allergyWords: ["loratadine", "antihistamine", "clarityn"],
    notIf: [], sideEffects: ["Headache", "Dry mouth", "Rarely, sleepiness"],
    seeDoctor: "Go to hospital at once for swelling of the face, lips or tongue, or trouble breathing. See a doctor if not better in 2 weeks.",
  },
  {
    slug: "chlorphenamine", name: "Chlorphenamine", brands: ["Piriton", "Chlorphenamine 4 mg"], group: "Allergy",
    use: "Itching, hives and allergy symptoms (it causes sleepiness)", ingredient: "chlorphenamine", classes: ["antihistamine", "sedative"],
    doses: [
      { from: 2 * Y, to: 6 * Y, text: "1 mg (2.5 ml of 2 mg/5 ml syrup) every 4 to 6 hours. No more than 6 mg in 24 hours." },
      { from: 6 * Y, to: 12 * Y, text: "2 mg (half a tablet, or 5 ml of syrup) every 4 to 6 hours. No more than 12 mg in 24 hours." },
      { from: 12 * Y, to: 65 * Y, text: "4 mg (one tablet) every 4 to 6 hours. No more than 24 mg (6 tablets) in 24 hours." },
    ],
    maxDays: 7, pregnancy: "avoid", breastfeeding: "avoid",
    avoidIf: ["glaucoma", "prostate", "epilepsy", "liver"], avoidWith: ["sedative", "maoi", "antihistamine"],
    allergyWords: ["chlorphenamine", "chlorpheniramine", "piriton", "antihistamine"],
    notIf: ["They need to drive, work machines or stay alert"],
    sideEffects: ["Sleepiness", "Dry mouth", "Blurred vision", "Children can become restless instead"],
    seeDoctor: "Go to hospital at once for swelling of the face, lips or tongue, or trouble breathing. See a doctor if not better in a week.",
  },
  {
    slug: "antacid", name: "Antacid (aluminium and magnesium hydroxide)", brands: ["Gestid", "Gelusil", "Antacid suspension"], group: "Stomach",
    use: "Heartburn and indigestion", ingredient: "aluminium and magnesium hydroxide", classes: [],
    doses: [{ from: 12 * Y, text: "10 to 20 ml after meals and at bedtime when needed. No more than 4 times a day." }],
    maxDays: 14, pregnancy: "ok", breastfeeding: "ok",
    avoidIf: ["kidney"], avoidWith: [],
    warnWith: { binds_antacid: "Take it at least 2 hours apart from your other medicines, as antacids can stop some of them working.", antimalarial: "Take it at least 2 hours apart from your malaria medicine." },
    allergyWords: ["antacid"], notIf: [],
    sideEffects: ["Constipation or loose stools"],
    seeDoctor: "See a doctor if it lasts more than 2 weeks, or at once for trouble swallowing, weight loss, vomiting, black stools or vomiting blood.",
  },
  {
    slug: "alginate", name: "Alginate heartburn liquid", brands: ["Gaviscon Liquid"], group: "Stomach",
    use: "Heartburn and acid coming up, including in pregnancy", ingredient: "sodium alginate", classes: [],
    doses: [{ from: 12 * Y, text: "10 to 20 ml after meals and at bedtime. No more than 4 times a day." }],
    maxDays: 14, pregnancy: "ok", breastfeeding: "ok",
    avoidIf: ["kidney", "heart_failure", "hypertension"], avoidWith: [],
    warnWith: { binds_antacid: "Take it at least 2 hours apart from your other medicines." },
    allergyWords: ["gaviscon", "alginate"], notIf: [],
    sideEffects: ["Rarely, bloating"],
    seeDoctor: "See a doctor if it lasts more than 2 weeks, or at once for trouble swallowing, weight loss, vomiting, black stools or vomiting blood.",
  },
  {
    slug: "omeprazole", name: "Omeprazole 20 mg", brands: ["Omeprazole 20 mg capsules", "Losec"], group: "Stomach",
    use: "Frequent heartburn (2 or more days a week)", ingredient: "omeprazole", classes: ["ppi"],
    doses: [{ from: 18 * Y, to: 55 * Y, text: "20 mg (one capsule) once a day before breakfast, swallowed whole. It can take 2 to 3 days to work." }],
    maxDays: 14, pregnancy: "avoid", breastfeeding: "avoid",
    avoidIf: ["liver"], avoidWith: ["clopidogrel", "methotrexate", "blood_thinner", "ppi"],
    allergyWords: ["omeprazole", "prazole", "ppi"],
    notIf: ["They have trouble swallowing, are losing weight, are vomiting, or have black stools (see a doctor instead)"],
    sideEffects: ["Headache", "Stomach upset, diarrhoea or constipation"],
    seeDoctor: "See a doctor if not better after 14 days, or at once for trouble swallowing, weight loss, vomiting, black stools or vomiting blood.",
  },
  {
    slug: "loperamide", name: "Loperamide", brands: ["Imodium", "Loperamide 2 mg"], group: "Diarrhoea",
    use: "Short bouts of watery diarrhoea in adults", ingredient: "loperamide", classes: [],
    doses: [{ from: 18 * Y, text: "4 mg (2 capsules) at first, then 2 mg (1 capsule) after each loose stool. No more than 6 capsules (12 mg) in 24 hours." }],
    maxDays: 2, pregnancy: "avoid", breastfeeding: "avoid",
    avoidIf: ["liver"], avoidWith: [], allergyWords: ["loperamide", "imodium"],
    notIf: ["There is blood or mucus in the stool", "They have a fever", "They took antibiotics in the last few weeks"],
    sideEffects: ["Constipation", "Bloating or stomach cramps"],
    seeDoctor: "Stop and see a doctor if it isn't better in 48 hours, or at once for blood in the stool, a high fever, a swollen belly or signs of dehydration. Keep drinking ORS.",
  },
  {
    slug: "hyoscine", name: "Hyoscine butylbromide", brands: ["Buscopan 10 mg"], group: "Stomach",
    use: "Stomach cramps and period-like cramping pain", ingredient: "hyoscine butylbromide", classes: [],
    doses: [{ from: 18 * Y, text: "10 mg (one tablet) 3 times a day. If needed, up to 20 mg (2 tablets) 4 times a day." }],
    maxDays: 7, pregnancy: "avoid", breastfeeding: "avoid",
    avoidIf: ["glaucoma", "prostate", "myasthenia"], avoidWith: [], allergyWords: ["hyoscine", "buscopan"],
    notIf: ["The pain is severe, keeps getting worse, or comes with fever, vomiting or blood (see a doctor instead)"],
    sideEffects: ["Dry mouth", "Blurred vision", "Fast heartbeat", "Constipation"],
    seeDoctor: "Go to hospital for severe or worsening belly pain, fever, vomiting, or blood in the stool. See a doctor if not better in a week.",
  },
  {
    slug: "simple-linctus", name: "Simple linctus", brands: ["Simple Linctus (sugar-free if diabetic)"], group: "Cough and cold",
    use: "A dry, tickly cough", ingredient: "simple linctus", classes: [],
    doses: [{ from: 18 * Y, text: "5 ml 3 to 4 times a day." }],
    maxDays: 7, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: ["linctus"],
    notIf: ["Avoid cough syrups with codeine or other strong ingredients"],
    sideEffects: ["Rarely, mild stomach upset"],
    seeDoctor: "See a doctor if the cough lasts more than 3 weeks, or at once for coughing blood, trouble breathing, chest pain or weight loss.",
  },
  {
    slug: "saline-drops", name: "Saline nose drops", brands: ["Sodium chloride 0.9% nose drops"], group: "Cough and cold",
    use: "A blocked or stuffy nose, including in babies", ingredient: "sodium chloride", classes: [],
    doses: [{ from: 0, text: "1 or 2 drops in each nostril when needed. For babies, use before feeds." }],
    maxDays: 7, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: [],
    notIf: [], sideEffects: ["Brief stinging"],
    seeDoctor: "See a doctor if a baby struggles to breathe or feed, or for a high fever.",
  },
  {
    slug: "clotrimazole-cream", name: "Clotrimazole 1% cream", brands: ["Canesten cream", "Clotrimazole cream"], group: "Skin",
    use: "Fungal skin infections: ringworm, athlete's foot, itchy rashes in skin folds", ingredient: "clotrimazole", classes: [],
    doses: [{ from: 2 * Y, text: "Apply thinly to the rash and the skin around it 2 or 3 times a day. Keep using it for 2 weeks after the rash has gone." }],
    maxDays: 28, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: ["clotrimazole", "canesten", "azole"],
    notIf: ["The rash is on the scalp or nails (it doesn't work there)", "The skin is broken, weeping or very painful"],
    sideEffects: ["Mild burning or itching where it's put on"],
    seeDoctor: "See a doctor if it isn't better in 2 weeks, keeps coming back, or spreads.",
  },
  {
    slug: "hydrocortisone-cream", name: "Hydrocortisone 1% cream", brands: ["Hydrocortisone 1% cream"], group: "Skin",
    use: "Itchy, red skin from insect bites, mild eczema or a skin reaction", ingredient: "hydrocortisone", classes: [],
    doses: [{ from: 10 * Y, text: "Apply thinly to the itchy area once or twice a day for up to 7 days." }],
    maxDays: 7, pregnancy: "avoid", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: ["hydrocortisone", "steroid cream"],
    notIf: ["The area is on the face, eyes or private parts", "The skin is broken or looks infected (yellow crust or pus), or it could be a fungal rash"],
    sideEffects: ["Mild stinging"],
    seeDoctor: "See a doctor if it isn't better in 7 days, or gets worse.",
  },
  {
    slug: "calamine", name: "Calamine lotion", brands: ["Calamine lotion"], group: "Skin",
    use: "Itchy skin: insect bites, heat rash, chickenpox spots", ingredient: "calamine", classes: [],
    doses: [{ from: 6, text: "Shake well and dab onto the itchy skin when needed." }],
    maxDays: 7, pregnancy: "ok", breastfeeding: "ok", avoidIf: [], avoidWith: [], allergyWords: ["calamine"],
    notIf: ["The skin is broken or weeping"], sideEffects: ["Dry skin"],
    seeDoctor: "See a doctor if the rash spreads fast, blisters, or comes with a fever.",
  },
  {
    slug: "mebendazole", name: "Mebendazole", brands: ["Vermox", "Mebendazole 100 mg"], group: "Worms",
    use: "Threadworms and other common worms", ingredient: "mebendazole", classes: [],
    doses: [{ from: 2 * Y, text: "One 100 mg tablet, chewed or swallowed, once. Repeat after 2 weeks if needed. Everyone at home should take it at the same time." }],
    maxDays: 1, pregnancy: "avoid", breastfeeding: "avoid", avoidIf: [], avoidWith: [], allergyWords: ["mebendazole", "vermox"],
    notIf: [], sideEffects: ["Stomach ache", "Diarrhoea"],
    seeDoctor: "See a doctor if worms are still seen after the second dose, or for weight loss or blood in the stool.",
  },
  {
    slug: "permethrin", name: "Permethrin 5% cream", brands: ["Permethrin 5% cream (Lyclear)"], group: "Skin",
    use: "Scabies (very itchy rash, worse at night, often between fingers)", ingredient: "permethrin", classes: [],
    doses: [{ from: 2 * Y, text: "On cool, dry skin, rub it over the whole body from the neck down, including between fingers and toes and under nails. Wash it off after 8 to 12 hours. Do it again after 7 days. Treat everyone at home on the same day, and wash bedding and clothes in hot water." }],
    maxDays: 7, pregnancy: "avoid", breastfeeding: "avoid", avoidIf: [], avoidWith: [], allergyWords: ["permethrin", "lyclear", "chrysanthem"],
    notIf: ["The skin is badly broken or infected"], sideEffects: ["Itching can last 2 to 4 weeks after treatment; this is normal"],
    seeDoctor: "See a doctor if the rash is still spreading 4 weeks after treatment, or looks infected.",
  },
  {
    slug: "folic-acid", name: "Folic acid 400 micrograms", brands: ["Folic acid 400 mcg"], group: "Pregnancy",
    use: "For women trying to get pregnant, and in the first 12 weeks of pregnancy, to protect the baby's spine and brain", ingredient: "folic acid", classes: [],
    doses: [{ from: 12 * Y, to: 55 * Y, text: "400 micrograms (one tablet) once a day, from before pregnancy until 12 weeks pregnant." }],
    maxDays: 84, pregnancy: "ok", breastfeeding: "ok", womenOnly: true,
    avoidIf: ["diabetes", "epilepsy", "sickle_cell"], avoidWith: ["folic_high", "antiepileptic"], allergyWords: ["folic"],
    notIf: ["She has diabetes, epilepsy, sickle cell, a BMI of 30 or more, or had a baby with a spine problem (she needs 5 mg from a doctor instead)"],
    sideEffects: ["Rarely, mild stomach upset"],
    seeDoctor: "Book antenatal care as soon as she knows she is pregnant.",
  },
];

export const MED_BY_SLUG = new Map(FORMULARY.map((m) => [m.slug, m]));
export const MED_SLUGS = FORMULARY.map((m) => m.slug) as [string, ...string[]];

/** The admin's changes to the list (Admin → Medicines): switched-off medicines, a pharmacist's note per medicine, extra rules for Dr. Pove. */
export interface MedSettings { off: string[]; notes: Record<string, string>; rules: string }
export const NO_MED_SETTINGS: MedSettings = { off: [], notes: {}, rules: "" };

export function cleanMedSettings(x: unknown): MedSettings {
  if (!x || typeof x !== "object") return NO_MED_SETTINGS;
  const r = x as Record<string, unknown>;
  const off = Array.isArray(r.off) ? r.off.filter((s): s is string => typeof s === "string" && MED_BY_SLUG.has(s)) : [];
  const notes: Record<string, string> = {};
  if (r.notes && typeof r.notes === "object") for (const [k, v] of Object.entries(r.notes as Record<string, unknown>)) if (MED_BY_SLUG.has(k) && typeof v === "string" && v.trim()) notes[k] = v.trim().slice(0, 600);
  return { off, notes, rules: typeof r.rules === "string" ? r.rules.trim().slice(0, 6000) : "" };
}

/** The list as Dr. Pove reads it on a call: what each is for, who it's for, who must not take it. Doses are in the written plan. */
export function formularyText(s: MedSettings = NO_MED_SETTINGS): string {
  const ages = (m: Med) => {
    const from = Math.min(...m.doses.map((d) => d.from)), to = Math.max(...m.doses.map((d) => d.to ?? Infinity));
    const f = from === 0 ? "any age" : from < 24 ? `from ${from} months` : `from ${from / 12} years`;
    return to === Infinity ? f : `${f} to ${to / 12} years`;
  };
  const lines = FORMULARY.filter((m) => !s.off.includes(m.slug)).map((m) => {
    const bits = [
      `${m.slug}: ${m.name} (${m.brands.join(", ")}). For ${m.use.toLowerCase()}. ${ages(m)}${m.womenOnly ? ", women only" : ""}.`,
      m.pregnancy === "avoid" ? "Not in pregnancy." : "",
      m.breastfeeding === "avoid" ? "Not when breastfeeding." : "",
      m.avoidIf.length ? `Not with: ${m.avoidIf.map((c) => CONDITIONS[c].toLowerCase()).join("; ")}.` : "",
      m.avoidWith.length ? `Not for people taking ${m.avoidWith.map((c) => MED_CLASSES[c]).join(", ")}.` : "",
      m.notIf.length ? `Also not if: ${m.notIf.join("; ")}.` : "",
      s.notes[m.slug] ? `Pharmacist's note: ${s.notes[m.slug]}` : "",
    ];
    return `- ${bits.filter(Boolean).join(" ")}`;
  });
  return `POVEON'S OVER-THE-COUNTER MEDICINE LIST (the only medicines you may suggest)\n${lines.join("\n")}${s.rules ? `\n\nEXTRA MEDICINE RULES FROM THE POVEON PHARMACIST (follow these over anything above)\n${s.rules}` : ""}`;
}
