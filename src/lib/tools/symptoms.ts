/**
 * Symptom Check: "Do I need a doctor?" It is a set of fixed, readable rules. There is no AI in it.
 * Every question, every red flag and every piece of advice below is written out by hand, so a doctor
 * can read it, change it and sign it off, and the same answers always give the same result.
 *
 * ⚠️ NEEDS CLINICAL SIGN-OFF BY A NIGERIAN DOCTOR BEFORE LAUNCH (see src/config/site.ts for the
 * other numbers that do). The rules lean towards caution: when in doubt, they send people to care.
 *
 * How it works: the person answers the emergency screen, picks a main symptom, says a little about
 * themselves (age group, pregnancy, long-term conditions) and answers a few questions for that
 * symptom. Every rule that matches is collected and the most urgent one decides the level.
 * The words say "common causes" and "possible", never "you have".
 */
import type { IconName } from "@/components/icons";

export type Level = "emergency" | "today" | "soon" | "home";
export const LEVEL_ORDER: Level[] = ["home", "soon", "today", "emergency"];
const rank = (l: Level) => LEVEL_ORDER.indexOf(l);

export type AgeBand = "baby" | "infant" | "child" | "youth" | "adult" | "senior";
export const AGE_BANDS: { value: AgeBand; label: string }[] = [
  { value: "baby", label: "Under 3 months" },
  { value: "infant", label: "3 to 11 months" },
  { value: "child", label: "1 to 4 years" },
  { value: "youth", label: "5 to 17 years" },
  { value: "adult", label: "18 to 64 years" },
  { value: "senior", label: "65 or older" },
];
/** From an age in whole years. Under 1 year is ambiguous (the person must say), so it returns null. */
export function bandFromAge(age: number | null | undefined): AgeBand | null {
  if (age == null || age < 1) return null;
  return age < 5 ? "child" : age < 18 ? "youth" : age < 65 ? "adult" : "senior";
}

export type Condition = "sickle" | "diabetes" | "bp" | "heart" | "kidney" | "weak" | "asthma";
export const CONDITIONS: { value: Condition; label: string }[] = [
  { value: "sickle", label: "Sickle cell disease (SS or SC)" },
  { value: "diabetes", label: "Diabetes" },
  { value: "bp", label: "High blood pressure" },
  { value: "heart", label: "Heart disease" },
  { value: "kidney", label: "Kidney disease" },
  { value: "asthma", label: "Asthma" },
  { value: "weak", label: "HIV, cancer treatment or steroids (weak defences)" },
];

export interface Ctx {
  band: AgeBand;
  sex: "female" | "male" | null;
  /** "Could be pregnant". */
  pregnant: boolean;
  conds: Condition[];
}
export type Answers = Record<string, string>;

export interface Opt { v: string; label: string }
export interface Question {
  id: string;
  text: string;
  sub?: string;
  options: Opt[];
  /** Pick as many as apply (the answer is the picked values joined by commas, or "none"). */
  multi?: boolean;
  /** Only ask when this is true. */
  when?: (a: Answers, c: Ctx) => boolean;
}
interface Rule { level: Level; why: string; when: (a: Answers, c: Ctx) => boolean }
interface Cause { name: string; plain: string; when?: (a: Answers, c: Ctx) => boolean }
export interface Symptom {
  id: string;
  label: string;
  icon: IconName;
  /** Words people type or say, including everyday Nigerian ones. */
  words: string[];
  qs: Question[];
  rules: Rule[];
  causes: Cause[];
  home: string[];
  watch: string[];
  tell: string[];
  /** Poveon tools that help with this. */
  tools?: string[];
}

/* ------------------------------------------------------------------ Small helpers */

const Y: Opt[] = [{ v: "yes", label: "Yes" }, { v: "no", label: "No" }];
const yn = (id: string, text: string, sub?: string, when?: Question["when"]): Question => ({ id, text, sub, options: Y, when });
const y = (a: Answers, k: string) => a[k] === "yes";
const m = (a: Answers, k: string, v: string) => (a[k] ?? "").split(",").includes(v);
const young = (c: Ctx) => c.band === "baby" || c.band === "infant" || c.band === "child";
const small = (c: Ctx) => c.band === "baby" || c.band === "infant";
const sevOver = (a: Answers) => a.sev === "mod" || a.sev === "severe";
const BP: Opt[] = [
  { v: "unk", label: "I haven't checked" }, { v: "ok", label: "Top number under 140" },
  { v: "hi", label: "Top number 140 to 179" }, { v: "vhi", label: "Top number 180 or more" },
];
const bpHigh = (a: Answers) => a.bp === "hi" || a.bp === "vhi";

/** Asked for every symptom. */
export const DURATION: Question = {
  id: "dur", text: "How long has it been going on?",
  options: [{ v: "today", label: "Started today" }, { v: "days", label: "1 to 3 days" }, { v: "week", label: "4 to 14 days" }, { v: "long", label: "More than 2 weeks" }],
};
export const SEVERITY: Question = {
  id: "sev", text: "How bad is it?",
  options: [{ v: "mild", label: "Mild", }, { v: "mod", label: "Moderate: it slows me down" }, { v: "severe", label: "Severe: I can't do my normal things" }],
};

/* ------------------------------------------------------------------ The emergency screen */

/** Asked first, before anything else. Any one of these means emergency care now. */
export const SCREEN: { id: string; label: string; why: string }[] = [
  { id: "breath", label: "Struggling to breathe, or can't say a full sentence without gasping", why: "Trouble breathing can get worse very fast." },
  { id: "chest", label: "Crushing chest pain or pressure that won't go away", why: "Chest pressure can mean a heart attack." },
  { id: "stroke", label: "Sudden face drooping, weakness in an arm or leg, or slurred speech", why: "These are signs of a stroke, where every minute counts." },
  { id: "faint", label: "Passed out and slow to wake up, or very confused", why: "Not waking or being very confused needs urgent care." },
  { id: "fit", label: "A seizure (fit)", why: "A fit needs to be checked urgently, especially if it is the first one." },
  { id: "bleed", label: "Bleeding that won't stop, or coughing or vomiting up blood", why: "Heavy bleeding needs urgent care." },
  { id: "allergy", label: "Swollen lips, tongue or throat, or a tight throat after food, a sting or medicine", why: "This can be a serious allergic reaction." },
  { id: "baby", label: "A baby or child who is floppy, won't wake properly or won't feed or drink", why: "Young children can get very sick quickly." },
  { id: "harm", label: "Thoughts of ending my life or hurting myself", why: "You deserve support right now." },
];

export interface Result {
  level: Level;
  reasons: string[];
  causes: { name: string; plain: string }[];
  now: string[];
  watch: string[];
  tell: string[];
  tools: string[];
}

const EMERGENCY_NOW = [
  "Call 112, or go to the nearest hospital emergency room now.",
  "Don't drive yourself. Ask someone to take you, or call a taxi or ambulance.",
  "Take your medicines (or a list of them) with you.",
  "Stay with the person. Don't give food or drink if they are drowsy or confused.",
];
const HARM_NOW = [
  "You are not alone, and this feeling can change. Please tell someone near you right now, and stay with them.",
  "Call 112, or go to the nearest hospital emergency room. Ask someone to go with you.",
  "Put away anything you could hurt yourself with, and stay in a room with other people.",
];

export function screenResult(flags: string[]): Result | null {
  const hit = SCREEN.filter((s) => flags.includes(s.id));
  if (!hit.length) return null;
  const harm = hit.length === 1 && hit[0].id === "harm";
  return {
    level: "emergency", reasons: hit.map((h) => h.why), causes: [],
    now: harm ? HARM_NOW : EMERGENCY_NOW, watch: [],
    tell: ["What happened and when it started", "Any medicines you take and any long-term conditions"],
    tools: [],
  };
}

/* ------------------------------------------------------------------ The symptoms */

export const SYMPTOMS: Symptom[] = [
  {
    id: "headache", label: "Headache", icon: "mind", tools: ["bp-week"],
    words: ["headache", "head pain", "head is paining", "my head", "migraine", "heavy head", "head"],
    qs: [
      yn("thunder", "Did it hit suddenly, like a thunderclap, or is it the worst headache of your life?"),
      yn("stiff", "Is the neck stiff, or does bright light hurt the eyes?"),
      yn("vision", "Any sudden change in sight: blurring, double vision or loss of vision?"),
      yn("head", "Did it start after a knock or fall on the head?"),
      yn("vomit", "Has there been vomiting more than once?", undefined, (a) => y(a, "head")),
      yn("fever", "Is there a fever, or does the body feel hot?"),
      { id: "bp", text: "What was the last blood pressure reading?", sub: "The top number. It is free at most pharmacies.", options: BP },
    ],
    rules: [
      { level: "emergency", why: "A sudden, worst-ever headache can be a bleed in the brain.", when: (a) => y(a, "thunder") },
      { level: "emergency", why: "Fever with a stiff neck can mean meningitis, which needs a hospital at once.", when: (a) => y(a, "stiff") && y(a, "fever") },
      { level: "today", why: "A stiff neck or light hurting the eyes should be checked today.", when: (a) => y(a, "stiff") },
      { level: "emergency", why: "Vomiting repeatedly after a blow to the head can mean pressure on the brain.", when: (a) => y(a, "head") && y(a, "vomit") },
      { level: "today", why: "After a knock to the head, a doctor should check.", when: (a) => y(a, "head") },
      { level: "emergency", why: "Sight changes with very high or pregnancy-related blood pressure are urgent.", when: (a, c) => y(a, "vision") && (a.bp === "vhi" || c.pregnant) },
      { level: "today", why: "Sudden changes in sight need to be checked today.", when: (a) => y(a, "vision") },
      { level: "today", why: "A top number of 180 or more is dangerously high.", when: (a) => a.bp === "vhi" },
      { level: "today", why: "High blood pressure with a headache in pregnancy can be pre-eclampsia.", when: (a, c) => c.pregnant && bpHigh(a) },
      { level: "today", why: "Fever with a headache in a child or someone with weak defences should be seen today.", when: (a, c) => y(a, "fever") && (young(c) || c.conds.includes("weak") || c.conds.includes("sickle")) },
      { level: "soon", why: "Fever with a headache is often malaria. Get a test within a day or two.", when: (a) => y(a, "fever") },
      { level: "soon", why: "Headaches that keep coming back are worth a check.", when: (a) => a.dur === "week" && sevOver(a) },
    ],
    causes: [
      { name: "Malaria", plain: "Very common here. Fever, chills and a headache together are a classic sign. A quick finger-prick test settles it.", when: (a) => y(a, "fever") },
      { name: "High blood pressure", plain: "Pressure that is too high can cause a thumping headache, often at the back of the head.", when: (a) => bpHigh(a) },
      { name: "Tension headache", plain: "The most common kind: a tight band-like ache from stress, poor sleep, skipped meals or too little water.", when: (a) => !y(a, "fever") },
      { name: "Migraine", plain: "A throbbing ache, often on one side, with sickness or light and noise bothering you. It runs in families.", when: (a) => !y(a, "fever") && sevOver(a) },
      { name: "Eye strain", plain: "Long hours on a screen, or glasses that need updating.", when: (a) => !y(a, "fever") && a.sev !== "severe" },
      { name: "Sinus infection", plain: "Pressure behind the eyes and cheeks with a blocked nose.", when: (a) => y(a, "fever") && a.dur !== "today" },
    ],
    home: ["Rest in a quiet, dim room and drink a big glass of water.", "Eat something. Skipped meals are a common trigger.", "Adults can take paracetamol as the label says. Don't take painkillers more than 2 or 3 days a week, or the headaches can get worse.", "If you have a home blood pressure machine, check your pressure."],
    watch: ["It comes on suddenly and is the worst you have had", "Fever with a stiff neck", "Confusion, weakness, trouble speaking or a fit", "Changes in your sight", "Vomiting again and again"],
    tell: ["When it started and what it feels like (throbbing, tight, stabbing)", "Your blood pressure readings", "Which painkillers you used, and how often"],
  },
  {
    id: "chest", label: "Chest pain", icon: "heart", tools: ["heart-rewind", "bp-week"],
    words: ["chest pain", "chest", "heart pain", "palpitation", "heart beating", "tight chest", "heartburn"],
    qs: [
      yn("crush", "Does it feel like pressure, squeezing or heaviness in the middle of the chest?"),
      yn("sweat", "Is there cold sweat, feeling sick or short of breath with it?"),
      yn("spread", "Does it spread to the arm, jaw, neck or back?"),
      yn("exert", "Does it start when walking or climbing and ease when resting?"),
      yn("sharp", "Is it sharp, and worse when breathing in or pressing on the chest?"),
      yn("clot", "Was there a recent long trip or time in bed, or a swollen, painful calf?"),
      yn("burn", "Is it a burning feeling after meals, with a sour taste?"),
    ],
    rules: [
      { level: "emergency", why: "Chest pressure with sweating or breathlessness can be a heart attack.", when: (a) => y(a, "crush") && (y(a, "sweat") || y(a, "spread")) },
      { level: "emergency", why: "Chest pain with cold sweat, sickness or breathlessness needs a hospital now.", when: (a) => y(a, "sweat") && (y(a, "exert") || y(a, "spread") || a.sev === "severe") },
      { level: "emergency", why: "Pain that spreads to the arm, jaw or back can be a heart attack.", when: (a) => y(a, "spread") && y(a, "exert") },
      { level: "emergency", why: "Sharp chest pain with a swollen calf or recent long trip can be a blood clot in the lung.", when: (a) => y(a, "clot") && y(a, "sharp") },
      { level: "today", why: "Pressure or heaviness in the chest should be checked today.", when: (a) => y(a, "crush") },
      { level: "today", why: "Pain that comes on with effort and eases with rest can be angina, from a heart that is short of blood.", when: (a) => y(a, "exert") },
      { level: "today", why: "A swollen calf or a long trip with chest pain can mean a clot.", when: (a) => y(a, "clot") },
      { level: "today", why: "Chest pain in someone with diabetes, high blood pressure or heart disease, or over 40, deserves a check today.", when: (a, c) => sevOver(a) && (c.band === "senior" || c.conds.some((x) => ["diabetes", "bp", "heart", "kidney"].includes(x))) },
      { level: "soon", why: "Chest pain should be checked by a doctor at least once.", when: (a) => !(y(a, "burn") && a.sev === "mild" && a.dur !== "long") },
    ],
    causes: [
      { name: "Heart not getting enough blood (angina or heart attack)", plain: "Pressure or squeezing that spreads or comes on with effort. This is why chest pain is never ignored.", when: (a) => y(a, "crush") || y(a, "exert") || y(a, "spread") },
      { name: "Acid reflux or heartburn", plain: "Stomach acid coming up. Burning behind the breastbone, worse after meals or lying down.", when: (a) => y(a, "burn") || !y(a, "crush") },
      { name: "Strained chest muscle or rib", plain: "Sharp pain that changes with breathing, movement or pressing on the chest.", when: (a) => y(a, "sharp") },
      { name: "Chest infection", plain: "Pain when breathing in, often with a cough and fever.", when: (a) => y(a, "sharp") },
      { name: "Blood clot in the lung", plain: "Rare but serious. Sharp pain with breathlessness after a long trip or bed rest.", when: (a) => y(a, "clot") },
      { name: "Anxiety or a panic attack", plain: "A racing heart, tight chest and fear. It feels frightening, but a doctor should rule out the heart first.", when: (a) => !y(a, "crush") && !y(a, "exert") },
    ],
    home: ["Sit down and rest. Loosen tight clothes.", "If it is burning after food, sit upright and avoid spicy, oily food, big meals and alcohol.", "Don't ignore it if it keeps coming back. Book a check this week."],
    watch: ["Pressure, squeezing or heaviness in the chest", "Pain that spreads to the arm, jaw or back", "Cold sweat, sickness or breathlessness", "Fainting or a very fast, uneven heartbeat"],
    tell: ["Exactly where it hurts and what it feels like", "What you were doing when it started and what makes it better or worse", "Your blood pressure and sugar, if you know them, and any heart history in the family"],
  },
  {
    id: "fever", label: "Fever", icon: "gauge", tools: [],
    words: ["fever", "temperature", "body hot", "body dey hot", "hot body", "chills", "shivering", "malaria", "feverish", "high temp"],
    qs: [
      { id: "temp", text: "What is the temperature?", sub: "Under the arm is fine. Add about half a degree.", options: [{ v: "unk", label: "Not measured" }, { v: "low", label: "Under 38°C" }, { v: "mid", label: "38 to 39.4°C" }, { v: "high", label: "39.5°C or more" }] },
      yn("stiff", "Is the neck stiff, or does light hurt the eyes?"),
      yn("spots", "Are there purple or red spots that don't fade when pressed with a clear glass?"),
      yn("drink", "Is it hard to drink, or is little urine coming out?"),
      { id: "also", text: "Anything else along with the fever?", sub: "Pick all that apply.", multi: true, options: [{ v: "chills", label: "Chills and sweating" }, { v: "headache", label: "Headache or body aches" }, { v: "cough", label: "Cough" }, { v: "throat", label: "Sore throat" }, { v: "urine", label: "Burning when passing urine" }, { v: "stomach", label: "Stomach pain" }, { v: "loose", label: "Vomiting or loose stool" }] },
    ],
    rules: [
      { level: "emergency", why: "A fever with a stiff neck or spots that don't fade can be meningitis or blood poisoning.", when: (a) => y(a, "stiff") || y(a, "spots") },
      { level: "emergency", why: "A fever in a baby under 3 months is always an emergency.", when: (a, c) => c.band === "baby" },
      { level: "emergency", why: "Fever in sickle cell disease can mean a fast, serious infection. Go to hospital now.", when: (a, c) => c.conds.includes("sickle") && a.temp !== "low" },
      { level: "today", why: "A baby with a fever should be seen today.", when: (a, c) => c.band === "infant" },
      { level: "today", why: "A high fever (39.5°C or more) should be seen today.", when: (a) => a.temp === "high" },
      { level: "today", why: "Fever with trouble drinking or very little urine can mean dehydration.", when: (a) => y(a, "drink") },
      { level: "today", why: "Fever when pregnant, or with weak defences, should be checked today.", when: (a, c) => c.pregnant || c.conds.includes("weak") },
      { level: "today", why: "A child with a fever that is not mild should be seen today.", when: (a, c) => c.band === "child" && a.temp !== "low" && a.temp !== "unk" },
      { level: "today", why: "A fever lasting more than 3 days needs a test: malaria, typhoid and others are common.", when: (a) => a.dur === "week" || a.dur === "long" },
      { level: "today", why: "Fever with burning urine and back pain can be a kidney infection.", when: (a) => m(a, "also", "urine") && sevOver(a) },
      { level: "soon", why: "Fever should be tested for malaria within a day or two.", when: () => true },
    ],
    causes: [
      { name: "Malaria", plain: "The commonest cause in Nigeria. Fever with chills, sweating and aches. A quick finger-prick test (RDT) gives the answer in 15 minutes.", when: (a) => !m(a, "also", "urine") || m(a, "also", "chills") },
      { name: "Typhoid fever", plain: "A slow, climbing fever with tiredness, stomach pain and sometimes loose or hard stool. Needs a blood test.", when: (a) => m(a, "also", "stomach") || a.dur === "week" || a.dur === "long" },
      { name: "Urine infection", plain: "Fever with burning when passing urine, or back or side pain.", when: (a) => m(a, "also", "urine") },
      { name: "Throat or chest infection", plain: "Fever with a sore throat or cough, often viral. A few need antibiotics.", when: (a) => m(a, "also", "cough") || m(a, "also", "throat") },
      { name: "Stomach infection", plain: "Fever with vomiting or loose stool, from food or water.", when: (a) => m(a, "also", "loose") },
      { name: "Flu or another virus", plain: "Body aches, tiredness and fever that settle in a few days with rest.", when: (a) => a.temp !== "high" },
    ],
    home: ["Get a malaria test (RDT) at a lab or pharmacy today. If it is positive, take the full course exactly as prescribed.", "Drink plenty of fluids, and rest.", "Wear light clothes. A lukewarm sponge can help. Avoid cold water and alcohol rubs.", "Paracetamol as the label says. Never give aspirin to a child."],
    watch: ["Stiff neck, a fit, or a rash of spots that don't fade", "Trouble breathing or fast breathing", "Not drinking, very little urine, or very sleepy", "Fever that lasts more than 3 days", "Fever in a baby, in pregnancy or with sickle cell disease"],
    tell: ["The temperature and how long the fever has lasted", "Whether malaria or typhoid tests were done, and the results", "Medicines taken so far, including antimalarials"],
  },
  {
    id: "cough", label: "Cough", icon: "lungs", tools: [],
    words: ["cough", "coughing", "catarrh", "cold", "flu", "phlegm", "sneez", "chest cold"],
    qs: [
      yn("choke", "Did it start suddenly after choking on food or an object?"),
      yn("fast", "Is the breathing fast, or are the ribs pulling in with each breath?"),
      yn("sob", "Is there wheezing or shortness of breath?"),
      yn("blood", "Is there any blood in the phlegm?"),
      yn("fever", "Is there a fever?"),
      yn("tb", "Night sweats or weight loss, or has someone close had TB?", undefined, (a) => a.dur === "week" || a.dur === "long"),
      yn("phlegm", "Is the phlegm thick yellow, green or rust-coloured?"),
    ],
    rules: [
      { level: "emergency", why: "Choking, or fast breathing with the ribs pulling in, is an emergency in a child.", when: (a, c) => y(a, "choke") || (y(a, "fast") && young(c)) },
      { level: "today", why: "Fast or laboured breathing should be seen today.", when: (a) => y(a, "fast") },
      { level: "today", why: "Blood in the phlegm should be checked today.", when: (a) => y(a, "blood") },
      { level: "today", why: "Wheezing or shortness of breath should be seen today.", when: (a) => y(a, "sob") },
      { level: "today", why: "A cough with fever in a baby, or someone with weak defences, should be seen today.", when: (a, c) => y(a, "fever") && (small(c) || c.conds.includes("weak") || c.conds.includes("sickle")) },
      { level: "soon", why: "A cough over 2 weeks needs a check for TB and other causes.", when: (a) => a.dur === "long" },
      { level: "soon", why: "A cough with night sweats or weight loss can be TB. Testing is free at government clinics.", when: (a) => y(a, "tb") },
      { level: "soon", why: "Fever with a thick phlegm cough can be a chest infection that needs treatment.", when: (a) => y(a, "fever") && y(a, "phlegm") },
    ],
    causes: [
      { name: "Common cold or flu", plain: "The usual cause: runny nose, sore throat and a cough that clears in a week or two.", when: (a) => !y(a, "sob") && a.dur !== "long" },
      { name: "Chest infection or pneumonia", plain: "Fever, thick phlegm and tiredness. It needs a doctor, and sometimes antibiotics.", when: (a) => y(a, "fever") || y(a, "phlegm") || y(a, "fast") },
      { name: "Asthma", plain: "Wheeze, a tight chest and coughing at night or with dust and cold air.", when: (a, c) => y(a, "sob") || c.conds.includes("asthma") },
      { name: "Allergy, dust or harmattan", plain: "A dry, tickly cough with sneezing and itchy eyes, often seasonal.", when: (a) => !y(a, "fever") },
      { name: "Tuberculosis (TB)", plain: "A cough over 2 weeks with night sweats and weight loss. Curable, and treatment is free.", when: (a) => y(a, "tb") || a.dur === "long" },
      { name: "Acid reflux", plain: "A dry cough that is worse at night or after meals.", when: (a) => !y(a, "fever") && (a.dur === "week" || a.dur === "long") },
    ],
    home: ["Drink warm fluids. Honey in warm water can soothe a cough (not for babies under 1 year).", "Steam or a humidifier can ease a blocked chest. Take care with hot water around children.", "Stay away from smoke, dust and strong smells. Rest.", "Wash hands often and cover coughs."],
    watch: ["Fast or difficult breathing", "Blue or grey lips", "Coughing up blood", "A cough that lasts more than 2 weeks", "A high fever that won't settle"],
    tell: ["How long the cough has lasted and what the phlegm looks like", "Any fever, night sweats or weight loss", "Whether you smoke, or live with someone who has TB"],
  },
  {
    id: "breath", label: "Short of breath", icon: "lungs", tools: [],
    words: ["breath", "breathing", "breathless", "wheez", "asthma", "gasp", "cannot breathe", "hard to breathe"],
    qs: [
      yn("rest", "Is there shortness of breath even when sitting still?"),
      yn("blue", "Are the lips or face turning blue or grey?"),
      yn("legs", "Are the ankles swollen, or are extra pillows needed to sleep?"),
      yn("wheeze", "Is there wheezing, a whistling sound when breathing out?"),
      yn("clot", "Was there a recent long trip or time in bed, or a swollen, painful calf?"),
      yn("fever", "Is there a fever or a cough?"),
    ],
    rules: [
      { level: "emergency", why: "Breathlessness at rest or blue lips needs emergency care.", when: (a) => y(a, "rest") || y(a, "blue") },
      { level: "emergency", why: "Sudden breathlessness after a long trip or with a swollen calf can be a clot in the lung.", when: (a) => y(a, "clot") && a.dur === "today" },
      { level: "today", why: "Breathlessness with swollen ankles can be a sign the heart is struggling.", when: (a) => y(a, "legs") },
      { level: "today", why: "Wheezing or breathlessness that is more than mild should be seen today.", when: (a) => sevOver(a) || y(a, "wheeze") },
      { level: "today", why: "Breathlessness in a child or a baby should be seen today.", when: (a, c) => young(c) },
      { level: "soon", why: "Breathlessness should always be checked, even if it is mild.", when: () => true },
    ],
    causes: [
      { name: "Asthma", plain: "Wheeze, a tight chest and breathlessness that comes and goes, often with dust, cold or exercise.", when: (a, c) => y(a, "wheeze") || c.conds.includes("asthma") },
      { name: "Chest infection", plain: "Breathlessness with cough and fever.", when: (a) => y(a, "fever") },
      { name: "Heart not pumping well", plain: "Breathless when lying flat, with swollen ankles.", when: (a, c) => y(a, "legs") || c.conds.includes("heart") },
      { name: "Anaemia (low blood)", plain: "Tiredness, a pale look and breathlessness on effort. Common with heavy periods, sickle cell and pregnancy.", when: (a, c) => !y(a, "fever") && (c.conds.includes("sickle") || c.pregnant || c.sex === "female") },
      { name: "Anxiety or a panic attack", plain: "Fast breathing, tingling fingers and fear. A doctor should rule out other causes first.", when: (a) => !y(a, "fever") && !y(a, "legs") },
      { name: "Blood clot in the lung", plain: "Rare but serious: sudden breathlessness after a long trip or bed rest.", when: (a) => y(a, "clot") },
    ],
    home: ["Sit upright, loosen tight clothes and breathe slowly.", "If you have an asthma inhaler, use it as your doctor told you.", "Don't wait for it to get worse."],
    watch: ["Breathlessness at rest, or struggling to speak", "Blue lips", "Chest pain", "Swollen legs or sleeping upright"],
    tell: ["When it started and what makes it worse", "Any asthma, heart or sickle cell history", "Medicines and inhalers used"],
  },
  {
    id: "stomach", label: "Stomach pain", icon: "pill", tools: [],
    words: ["stomach", "belly", "belle", "tummy", "abdomen", "abdominal", "ulcer", "stomach pain", "belle pain", "cramps", "cramp", "gas", "bloat"],
    qs: [
      { id: "where", text: "Where is the pain?", options: [{ v: "up", label: "Upper middle" }, { v: "right", label: "Lower right" }, { v: "left", label: "Lower left" }, { v: "low", label: "Lower middle" }, { v: "all", label: "All over" }] },
      yn("hard", "Is the belly hard, very tender, or does any movement or cough make it hurt much more?"),
      yn("vomit", "Is there vomiting, and can fluids not be kept down?"),
      yn("stool", "Is there black, tarry or bloody stool?"),
      yn("fever", "Is there a fever?"),
      yn("yellow", "Are the eyes or skin turning yellow?"),
      yn("bleed", "Is there vaginal bleeding or feeling faint?", undefined, (a, c) => c.pregnant),
      yn("burn", "Is it a burning pain, better or worse with eating?", undefined, (a) => a.where === "up"),
    ],
    rules: [
      { level: "emergency", why: "A hard, very tender belly can mean a burst appendix or gut.", when: (a) => y(a, "hard") },
      { level: "emergency", why: "Black, tarry or bloody stool can mean bleeding in the gut.", when: (a) => y(a, "stool") },
      { level: "emergency", why: "Belly pain with bleeding or faintness when pregnancy is possible can be an ectopic pregnancy.", when: (a, c) => c.pregnant && y(a, "bleed") },
      { level: "today", why: "Lower right pain with fever or vomiting can be appendicitis.", when: (a) => a.where === "right" && (y(a, "fever") || y(a, "vomit")) },
      { level: "today", why: "Belly pain when pregnancy is possible should be seen today.", when: (a, c) => c.pregnant && a.where !== "up" },
      { level: "today", why: "Vomiting with pain, when fluids can't be kept down, risks dehydration.", when: (a) => y(a, "vomit") },
      { level: "today", why: "Yellow eyes or skin with belly pain needs a check today.", when: (a) => y(a, "yellow") },
      { level: "today", why: "Stomach pain in sickle cell disease can be a crisis.", when: (a, c) => c.conds.includes("sickle") && sevOver(a) },
      { level: "today", why: "Fever with belly pain should be seen today.", when: (a) => y(a, "fever") && sevOver(a) },
      { level: "soon", why: "Lower right pain that keeps getting worse should be checked.", when: (a) => a.where === "right" },
      { level: "soon", why: "Pain that keeps coming back is worth a check for ulcers and the H. pylori germ.", when: (a) => a.dur === "week" || a.dur === "long" },
    ],
    causes: [
      { name: "Gastritis or stomach ulcer", plain: "Burning in the upper belly, often with spicy food, skipped meals, painkillers or the H. pylori germ. Very common, and it can be tested and treated.", when: (a) => a.where === "up" || y(a, "burn") },
      { name: "Indigestion and gas", plain: "Bloating, cramps and burping after heavy or fatty meals.", when: (a) => a.sev !== "severe" && !y(a, "fever") },
      { name: "Stomach infection or food poisoning", plain: "Cramps with vomiting or loose stool after bad food or water.", when: (a) => y(a, "vomit") || a.dur === "today" },
      { name: "Appendicitis", plain: "Pain that starts near the navel and moves to the lower right, with fever and sickness. It needs surgery.", when: (a) => a.where === "right" },
      { name: "Typhoid or malaria", plain: "Belly pain with fever. Both are common and testable.", when: (a) => y(a, "fever") },
      { name: "Constipation", plain: "Cramps in the lower belly, with hard or infrequent stool.", when: (a) => a.where === "left" || a.where === "low" },
      { name: "Period pain or a womb or urine problem", plain: "Lower belly cramps around the period, or burning when passing urine.", when: (a, c) => c.sex === "female" && (a.where === "low" || a.where === "right" || a.where === "left") },
      { name: "A pregnancy problem", plain: "Pain in early pregnancy needs a scan to be sure the pregnancy is in the right place.", when: (a, c) => c.pregnant },
    ],
    home: ["Sip water, and eat small plain meals (rice, pap, banana).", "Avoid spicy, oily food, alcohol and painkillers such as ibuprofen or diclofenac, which can irritate the stomach.", "A warm cloth on the belly can ease cramps.", "Don't take strong laxatives or leftover antibiotics."],
    watch: ["A hard belly or pain that keeps getting worse", "Vomiting that won't stop", "Black or bloody stool", "Fever, or yellow eyes", "Pain with a missed period and bleeding"],
    tell: ["Where the pain started and where it is now", "Links to food, vomiting and your stool", "Date of the last period if you could be pregnant"],
  },
  {
    id: "vomdiarr", label: "Vomiting or diarrhoea", icon: "drop", tools: [],
    words: ["vomit", "diarr", "running stomach", "purge", "purging", "loose stool", "throwing up", "nausea", "stooling", "runny stool", "loose motion"],
    qs: [
      yn("keep", "Is it impossible to keep fluids down?"),
      yn("urine", "Is there very little urine, or is it very dark?"),
      yn("dry", "Is there a dry mouth, sunken eyes, or extreme sleepiness?"),
      yn("rice", "Is the stool like rice water, with many watery stools in a day?"),
      yn("blood", "Is there blood in the stool?"),
      yn("fever", "Is there a fever?"),
    ],
    rules: [
      { level: "emergency", why: "A young child who is dry, sunken-eyed or very sleepy needs hospital care now.", when: (a, c) => young(c) && (y(a, "dry") || (y(a, "keep") && y(a, "urine"))) },
      { level: "emergency", why: "Severe dehydration, with a dry mouth, sunken eyes and sleepiness, is an emergency.", when: (a) => y(a, "dry") && y(a, "rice") },
      { level: "today", why: "Signs of dehydration need treatment today.", when: (a) => y(a, "dry") || y(a, "urine") },
      { level: "today", why: "Not keeping fluids down needs treatment today.", when: (a) => y(a, "keep") },
      { level: "today", why: "Rice-water stool can be cholera, which needs urgent rehydration.", when: (a) => y(a, "rice") },
      { level: "today", why: "Blood in the stool should be checked today.", when: (a) => y(a, "blood") },
      { level: "today", why: "Vomiting or diarrhoea in a baby, or with diabetes or sickle cell, should be seen today.", when: (a, c) => small(c) || c.conds.includes("diabetes") || c.conds.includes("sickle") },
      { level: "today", why: "Fever with vomiting or diarrhoea, in a child or pregnancy, should be seen today.", when: (a, c) => y(a, "fever") && (young(c) || c.pregnant) },
      { level: "soon", why: "Diarrhoea lasting more than 3 days should be tested for typhoid and other infections.", when: (a) => a.dur === "week" || a.dur === "long" },
      { level: "soon", why: "Fever with these symptoms: get tested for malaria and typhoid.", when: (a) => y(a, "fever") },
    ],
    causes: [
      { name: "Stomach infection from food or water", plain: "By far the commonest cause. It usually settles in 2 to 3 days if fluids are replaced.", when: () => true },
      { name: "Malaria", plain: "Vomiting and loose stool can come with malaria, especially in children.", when: (a) => y(a, "fever") },
      { name: "Typhoid fever", plain: "Fever with stomach pain and loose or hard stool that goes on for days.", when: (a) => y(a, "fever") || a.dur === "week" || a.dur === "long" },
      { name: "Cholera", plain: "Sudden, large, rice-water stools. Dangerous fast, but treatable with rehydration.", when: (a) => y(a, "rice") },
      { name: "A medicine, or pregnancy sickness", plain: "Some medicines and early pregnancy cause sickness.", when: (a, c) => c.pregnant },
    ],
    home: ["Drink ORS (oral rehydration salts) a little at a time, often. Mix one sachet in the amount of clean water on the packet.", "Children can also take zinc for 10 days if you can get it, and should keep eating and breastfeeding.", "Eat small plain meals when you can. Avoid sugary drinks and alcohol.", "Wash hands with soap after the toilet and before food. Don't give anti-diarrhoea medicine to children."],
    watch: ["Can't keep any fluids down", "Very little urine, dry mouth or sunken eyes", "Blood in the stool", "Very sleepy, floppy or confused", "More than 3 days without improvement"],
    tell: ["How many times, and for how many days", "What was eaten or drunk before it started", "Any fever, and anyone else at home with the same illness"],
  },
  {
    id: "dizzy", label: "Dizzy or faint", icon: "wave", tools: ["bp-week"],
    words: ["dizz", "faint", "giddy", "spinning", "light-headed", "lightheaded", "weak", "blackout", "passed out"],
    qs: [
      yn("passed", "Did the person pass out?"),
      yn("neuro", "Any double vision, trouble speaking, weakness on one side, or a sudden severe headache?"),
      yn("palp", "Is there a racing, pounding or uneven heartbeat, or chest discomfort?"),
      yn("spin", "Does the room spin, with sickness?"),
      yn("stand", "Does it happen mainly when standing up quickly?"),
      yn("sugar", "Shaky, sweaty and hungry, or on diabetes medicine?"),
      { id: "bp", text: "What was the last blood pressure reading?", options: BP },
    ],
    rules: [
      { level: "emergency", why: "Dizziness with weakness on one side, double vision or trouble speaking can be a stroke.", when: (a) => y(a, "neuro") },
      { level: "emergency", why: "Passing out with a pounding heartbeat or chest discomfort can be a heart rhythm problem.", when: (a) => y(a, "passed") && y(a, "palp") },
      { level: "today", why: "Passing out should always be checked by a doctor.", when: (a) => y(a, "passed") },
      { level: "today", why: "A racing or uneven heartbeat with dizziness should be checked today.", when: (a) => y(a, "palp") },
      { level: "today", why: "A top blood pressure of 180 or more, or very low, with dizziness is urgent.", when: (a) => a.bp === "vhi" },
      { level: "today", why: "Dizziness in pregnancy should be checked today.", when: (a, c) => c.pregnant && sevOver(a) },
      { level: "soon", why: "Vertigo or ringing and hearing loss in one ear should be checked in a few days.", when: (a) => y(a, "spin") && a.dur !== "today" },
      { level: "soon", why: "Dizziness that keeps happening should be checked, including blood pressure and a blood count.", when: (a) => a.dur === "week" || a.dur === "long" },
    ],
    causes: [
      { name: "Standing up too fast or dehydration", plain: "Blood pressure dips for a moment when standing. It is worse if you haven't had enough to drink, or in the heat.", when: (a) => y(a, "stand") || !y(a, "spin") },
      { name: "Low blood sugar", plain: "Shaky, sweaty and hungry, relieved by food. If on diabetes medicine, it is important to tell a doctor.", when: (a) => y(a, "sugar") },
      { name: "Anaemia (low blood)", plain: "Tiredness, a pale look and dizziness, common with heavy periods, sickle cell and pregnancy.", when: (a, c) => c.sex === "female" || c.conds.includes("sickle") || c.pregnant },
      { name: "Inner ear problem (vertigo)", plain: "The room spins when you turn the head or lie down. It is usually harmless and treatable.", when: (a) => y(a, "spin") },
      { name: "High blood pressure, or BP tablets that are too strong", plain: "Both can make you dizzy. A reading and a review of your medicine will tell.", when: (a, c) => bpHigh(a) || c.conds.includes("bp") },
      { name: "Malaria or another infection", plain: "Weakness and dizziness with a fever.", when: (a) => a.dur !== "long" },
      { name: "Anxiety", plain: "Lightheadedness with fast breathing and a racing heart.", when: (a) => !y(a, "spin") && !y(a, "passed") },
    ],
    home: ["Sit or lie down at once. Drink water and eat something.", "Stand up slowly, and avoid long periods in the heat.", "Don't drive or climb until it has passed.", "Check your blood pressure, and your sugar if you have diabetes."],
    watch: ["Fainting", "Chest pain or a pounding heartbeat", "Weakness on one side, trouble speaking or double vision", "A sudden severe headache"],
    tell: ["What you were doing when it happened", "Whether you passed out, and for how long", "Your blood pressure, sugar and medicines"],
  },
  {
    id: "swelling", label: "Swelling", icon: "drop", tools: ["bp-week", "lab-explainer"],
    words: ["swell", "swollen", "puffy", "oedema", "edema", "big leg", "leg swell", "feet swell", "face swell"],
    qs: [
      { id: "where", text: "Where is the swelling?", options: [{ v: "one", label: "One leg or foot" }, { v: "both", label: "Both legs or feet" }, { v: "face", label: "Face or around the eyes" }, { v: "hands", label: "Hands or all over" }] },
      yn("hot", "Is it red, hot and painful?"),
      yn("breath", "Is there shortness of breath, or extra pillows needed to sleep?"),
      yn("foam", "Is the urine foamy or cola-coloured?"),
      yn("head", "Is there a severe headache or sight changes?", undefined, (a, c) => c.pregnant),
      yn("tab", "Are amlodipine or nifedipine (blood pressure tablets) taken?", undefined, (a) => a.where === "both"),
      yn("end", "Is it worse by evening and better after raising the feet?", undefined, (a) => a.where === "both"),
    ],
    rules: [
      { level: "emergency", why: "Swelling with breathlessness at rest can be heart failure or a clot.", when: (a) => y(a, "breath") && a.sev === "severe" },
      { level: "emergency", why: "Swelling with a severe headache or sight changes in pregnancy can be pre-eclampsia.", when: (a, c) => c.pregnant && y(a, "head") },
      { level: "today", why: "A swollen, painful leg on one side can be a blood clot.", when: (a) => a.where === "one" && sevOver(a) },
      { level: "today", why: "A red, hot, painful swelling can be an infection.", when: (a) => y(a, "hot") },
      { level: "today", why: "Swelling with breathlessness should be seen today.", when: (a) => y(a, "breath") },
      { level: "today", why: "Swelling in pregnancy, especially of the face and hands, should be checked today.", when: (a, c) => c.pregnant && (a.where === "face" || a.where === "hands") },
      { level: "soon", why: "A puffy face with foamy urine can be a kidney problem.", when: (a) => a.where === "face" || y(a, "foam") },
      { level: "soon", why: "A swollen leg on one side should be checked.", when: (a) => a.where === "one" },
      { level: "soon", why: "Swelling of both legs that doesn't go away should be checked for heart, kidney and liver causes.", when: (a) => a.where === "both" && !(y(a, "end") && a.dur !== "long") },
    ],
    causes: [
      { name: "Standing or sitting too long", plain: "Fluid collects in the feet by evening, especially in the heat. It goes down after raising the feet.", when: (a) => y(a, "end") || a.where === "both" },
      { name: "A blood pressure tablet (such as amlodipine)", plain: "A well-known side effect. Don't stop it yourself, but tell your doctor.", when: (a) => y(a, "tab") },
      { name: "Heart, kidney or liver problems", plain: "When these organs are struggling, fluid builds up in the legs. A doctor can check with simple tests.", when: (a) => a.where === "both" || y(a, "breath") || y(a, "foam") },
      { name: "Blood clot in the leg", plain: "One leg, painful, warm or swollen, especially after a long trip or time in bed.", when: (a) => a.where === "one" },
      { name: "Skin infection (cellulitis)", plain: "A red, hot, tender area, sometimes with fever.", when: (a) => y(a, "hot") },
      { name: "Pregnancy swelling or pre-eclampsia", plain: "Mild foot swelling is normal, but sudden swelling of the face and hands is a warning sign.", when: (a, c) => c.pregnant },
    ],
    home: ["Rest with the legs raised above heart level.", "Cut back on salt, and on seasoning cubes.", "Walk around regularly. Avoid sitting for long periods.", "Don't take water tablets or herbal mixtures without advice."],
    watch: ["Shortness of breath, or needing to sleep upright", "One leg that is painful, red or hot", "A puffy face with foamy urine", "Swelling that keeps getting worse"],
    tell: ["Where the swelling is and how long it has been there", "Your blood pressure and your medicines", "Whether urine has changed, or you are short of breath"],
  },
  {
    id: "throat", label: "Sore throat", icon: "mic", tools: [],
    words: ["throat", "tonsil", "swallow", "sore throat", "voice", "hoarse", "painful swallow"],
    qs: [
      yn("drool", "Is it hard to swallow even saliva, or is there drooling, a muffled voice, or trouble opening the mouth?"),
      yn("noisy", "Is there noisy or difficult breathing?"),
      yn("fever", "Is there a fever (38°C or more)?"),
      yn("patches", "Are there white patches on the tonsils, and swollen glands in the neck?"),
      yn("cold", "Is there a runny nose, sneezing or cough?"),
    ],
    rules: [
      { level: "emergency", why: "Trouble swallowing saliva or noisy breathing can be a dangerous swelling in the throat.", when: (a) => y(a, "drool") || y(a, "noisy") },
      { level: "today", why: "A high fever with a very sore throat should be seen today.", when: (a) => y(a, "fever") && a.sev === "severe" },
      { level: "today", why: "A sore throat in a baby, or with weak defences, should be seen today.", when: (a, c) => small(c) || c.conds.includes("weak") },
      { level: "soon", why: "White patches and swollen glands without a cough can be strep throat, which needs antibiotics.", when: (a) => y(a, "patches") && !y(a, "cold") },
      { level: "soon", why: "A sore throat lasting more than a week should be checked.", when: (a) => a.dur === "week" || a.dur === "long" },
    ],
    causes: [
      { name: "A cold or flu virus", plain: "The commonest cause, with a runny nose and cough. It clears in about a week and does not need antibiotics.", when: (a) => y(a, "cold") || !y(a, "patches") },
      { name: "Strep throat or tonsillitis", plain: "A very sore throat, fever and white patches on the tonsils. It needs a doctor.", when: (a) => y(a, "patches") || y(a, "fever") },
      { name: "Acid reflux", plain: "A sore, burning throat in the morning.", when: (a) => !y(a, "fever") && a.dur !== "today" },
      { name: "Dry air, dust or harmattan", plain: "A scratchy throat without fever.", when: (a) => !y(a, "fever") },
    ],
    home: ["Gargle warm salt water, drink warm fluids and rest your voice.", "Adults can take paracetamol as the label says, and suck lozenges.", "Avoid smoke and very cold drinks.", "Don't take antibiotics without a prescription."],
    watch: ["Trouble breathing or swallowing saliva", "A very high fever", "A sore throat lasting more than a week", "A rash, or joint pains after a sore throat"],
    tell: ["How long, and whether there is a fever or cough", "Any white patches or neck swelling", "Any allergies to medicines"],
  },
  {
    id: "urine", label: "Pain passing urine", icon: "flask", tools: [],
    words: ["urine", "urinat", "pee", "peeing", "uti", "burning urine", "pepper", "pain when peeing", "weewee"],
    qs: [
      yn("stuck", "Is it impossible to pass urine at all, for 8 hours or more, with a full, painful bladder?"),
      yn("fever", "Is there a fever, shaking chills or pain in the side or back?"),
      yn("blood", "Is there blood in the urine?"),
      yn("disch", "Is there a discharge or sores in the private parts, or a new partner?"),
    ],
    rules: [
      { level: "emergency", why: "Being unable to pass urine at all needs urgent care.", when: (a) => y(a, "stuck") },
      { level: "today", why: "Fever or back pain with burning urine can be a kidney infection.", when: (a) => y(a, "fever") },
      { level: "today", why: "A urine infection in pregnancy, or in a child or a man, should be treated today.", when: (a, c) => c.pregnant || young(c) || c.sex === "male" },
      { level: "today", why: "A urine infection with diabetes or sickle cell should be treated today.", when: (a, c) => c.conds.includes("diabetes") || c.conds.includes("sickle") },
      { level: "soon", why: "Blood in the urine should be checked.", when: (a) => y(a, "blood") },
      { level: "soon", why: "Discharge or sores can mean an infection that needs testing.", when: (a) => y(a, "disch") },
      { level: "soon", why: "Burning when passing urine usually needs a urine test and antibiotics.", when: (a) => a.dur !== "today" || sevOver(a) },
    ],
    causes: [
      { name: "Urine infection (UTI)", plain: "Very common, especially in women. Burning, frequent small amounts and strong-smelling urine. A urine test and a short course of antibiotics usually cure it.", when: (a) => !y(a, "disch") },
      { name: "Kidney infection", plain: "Fever, chills and pain in the side or back with a urine infection.", when: (a) => y(a, "fever") },
      { name: "A sexually transmitted infection", plain: "Burning with a discharge or sores. It needs testing, and partners may need treating.", when: (a) => y(a, "disch") },
      { name: "Kidney stones", plain: "Severe pain in the side that comes in waves, sometimes with blood in the urine.", when: (a) => y(a, "blood") || a.sev === "severe" },
      { name: "A vaginal infection or yeast", plain: "Burning, itching and discharge, often with irritation.", when: (a, c) => c.sex === "female" && y(a, "disch") },
      { name: "Not enough water", plain: "Strong, dark urine can sting.", when: (a) => !y(a, "fever") && !y(a, "disch") },
    ],
    home: ["Drink plenty of water through the day. Don't hold urine.", "Get a urine test before taking antibiotics. Don't use leftover antibiotics.", "Avoid alcohol and very sugary drinks until it settles."],
    watch: ["Fever, chills or pain in the side or back", "Blood in the urine", "Being unable to pass urine", "Symptoms in pregnancy"],
    tell: ["When it started, and if this has happened before", "Any discharge, fever or pain in the side", "Any pregnancy, diabetes or kidney history"],
  },
  {
    id: "back", label: "Back pain", icon: "ruler", tools: [],
    words: ["back", "waist", "spine", "backache", "lower back", "waist pain", "back pain", "sciatica"],
    qs: [
      yn("legweak", "Is there weakness or numbness in the legs, trouble passing urine or stool, or numbness in the buttocks or private area?"),
      yn("injury", "Did it start after a fall or accident?"),
      yn("fever", "Is there a fever?"),
      yn("night", "Is the pain worse at night or at rest, with weight loss?"),
      yn("leg", "Does the pain shoot down one leg?"),
      yn("lift", "Did it start after heavy lifting or an awkward movement, and is it better with rest?"),
    ],
    rules: [
      { level: "emergency", why: "Back pain with leg weakness, numbness in the groin or bladder or bowel changes can be pressure on the spinal nerves.", when: (a) => y(a, "legweak") },
      { level: "today", why: "Back pain after a fall or accident should be checked today.", when: (a) => y(a, "injury") },
      { level: "today", why: "Back pain with a fever can be an infection of the spine or kidney.", when: (a) => y(a, "fever") },
      { level: "today", why: "Severe pain in sickle cell disease can be a crisis.", when: (a, c) => c.conds.includes("sickle") && sevOver(a) },
      { level: "soon", why: "Pain that is worse at night or with weight loss needs a check.", when: (a) => y(a, "night") },
      { level: "soon", why: "Pain shooting down a leg for more than a week should be seen.", when: (a) => y(a, "leg") && a.dur !== "today" && a.dur !== "days" },
      { level: "soon", why: "Back pain lasting more than 2 weeks should be checked.", when: (a) => a.dur === "long" },
    ],
    causes: [
      { name: "Muscle strain", plain: "By far the commonest cause. Pain after lifting, bending or a long time in one position. It usually settles in 1 to 2 weeks.", when: (a) => y(a, "lift") || !y(a, "leg") },
      { name: "A slipped or pinched disc (sciatica)", plain: "Pain that shoots down the leg, sometimes with tingling.", when: (a) => y(a, "leg") },
      { name: "Kidney or urine problem", plain: "Pain in the side or back under the ribs, with fever or burning urine.", when: (a) => y(a, "fever") },
      { name: "Sickle cell crisis", plain: "Deep, severe pain in the back or bones.", when: (a, c) => c.conds.includes("sickle") },
      { name: "Wear and tear (arthritis)", plain: "A stiff, aching back, more common after 40.", when: (a, c) => c.band === "senior" || c.band === "adult" },
    ],
    home: ["Keep moving gently. Bed rest for more than a day or two makes it worse.", "A warm compress and gentle stretching can ease it.", "Adults can take paracetamol as the label says. Avoid ibuprofen if you have a stomach ulcer or kidney disease.", "Lift with your knees, not your back."],
    watch: ["Weakness or numbness in the legs", "Trouble passing urine or stool", "Fever with the pain", "Pain after a fall, or that gets worse at night"],
    tell: ["How it started and what makes it better or worse", "Any leg weakness, numbness or bladder changes", "Your job and any heavy lifting"],
  },
  {
    id: "bodypain", label: "Joint or body pain", icon: "walk", tools: [],
    words: ["joint", "body pain", "body ache", "knee", "bone", "arthritis", "muscle", "joint pain", "legs pain", "body dey pain me", "pain"],
    qs: [
      yn("hotjoint", "Is one joint hot, red and swollen, so that it can't be moved?"),
      yn("fever", "Is there a fever?"),
      yn("injury", "Did it start after a fall or injury?"),
      yn("morning", "Is there stiffness for more than 30 minutes in the morning, in several joints?"),
      yn("toe", "Did the big toe, ankle or knee swell up suddenly in the night?"),
    ],
    rules: [
      { level: "emergency", why: "Severe pain in sickle cell disease that normal medicine hasn't eased needs hospital care.", when: (a, c) => c.conds.includes("sickle") && a.sev === "severe" },
      { level: "today", why: "A hot, red, swollen joint can be an infection of the joint and must be seen today.", when: (a) => y(a, "hotjoint") },
      { level: "today", why: "Pain after a fall, or that can't be put weight on, should be checked.", when: (a) => y(a, "injury") && sevOver(a) },
      { level: "today", why: "Fever with joint or body pain should be tested for malaria and other infections today.", when: (a) => y(a, "fever") && sevOver(a) },
      { level: "today", why: "Pain in sickle cell disease that is more than mild should be seen today.", when: (a, c) => c.conds.includes("sickle") && a.sev === "mod" },
      { level: "soon", why: "Fever with body pain: test for malaria.", when: (a) => y(a, "fever") },
      { level: "soon", why: "Morning stiffness in several joints can be rheumatoid arthritis, which is treatable.", when: (a) => y(a, "morning") },
      { level: "soon", why: "Pain lasting more than 2 weeks should be checked.", when: (a) => a.dur === "long" },
    ],
    causes: [
      { name: "Malaria or another infection", plain: "Fever with aches in the body and joints.", when: (a) => y(a, "fever") },
      { name: "Sickle cell pain crisis", plain: "Deep, severe pain in the bones, joints or back. It needs prompt treatment.", when: (a, c) => c.conds.includes("sickle") },
      { name: "Wear and tear (osteoarthritis)", plain: "Aching knees, hips or hands that stiffen after rest. Common after 40.", when: (a, c) => !y(a, "fever") && (c.band === "adult" || c.band === "senior") },
      { name: "Gout", plain: "A sudden, very painful, swollen big toe or ankle, often at night.", when: (a) => y(a, "toe") },
      { name: "Rheumatoid arthritis", plain: "Stiff, swollen joints on both sides, especially in the morning.", when: (a) => y(a, "morning") },
      { name: "Overwork or a muscle strain", plain: "Aches after hard physical work or a new activity.", when: (a) => !y(a, "fever") && !y(a, "hotjoint") },
    ],
    home: ["Rest the sore area, then move gently. A warm cloth can ease stiff joints.", "Drink plenty of water. This matters especially in sickle cell disease.", "Adults can take paracetamol as the label says. Avoid ibuprofen with a stomach ulcer or kidney disease.", "Watch your weight and keep gently active."],
    watch: ["A hot, red, swollen joint", "Fever with the pain", "Pain you can't put weight on", "Severe pain with sickle cell disease"],
    tell: ["Which joints, and whether both sides hurt", "Morning stiffness, fever or swelling", "Medicines taken for the pain"],
  },
  {
    id: "rash", label: "Skin rash or itch", icon: "leaf", tools: [],
    words: ["rash", "itch", "skin", "boil", "spots", "bumps", "scabies", "ringworm", "pimple", "hives"],
    qs: [
      yn("swell", "Are the lips, face or tongue swollen, or is the throat tight or breathing difficult?"),
      yn("spots", "Are there purple or red spots that don't fade when pressed with a clear glass?"),
      yn("mouth", "Are there sores in the mouth or eyes with widespread blistering or peeling skin?"),
      yn("fever", "Is there a fever?"),
      yn("band", "Are there painful blisters in a strip on one side of the body?"),
      yn("hot", "Is the skin red, hot, painful and spreading quickly?"),
      yn("new", "Was a new medicine, food, soap or cream started in the last 2 weeks?"),
      yn("night", "Is it very itchy, worse at night, with others at home itchy too?"),
    ],
    rules: [
      { level: "emergency", why: "Swelling of the lips or tongue, or trouble breathing, with a rash can be a serious allergic reaction.", when: (a) => y(a, "swell") },
      { level: "emergency", why: "Spots that don't fade, with fever, can be a serious infection.", when: (a) => y(a, "spots") },
      { level: "emergency", why: "Blisters and sores in the mouth or eyes can be a severe drug reaction.", when: (a) => y(a, "mouth") },
      { level: "today", why: "Painful blisters in a band on one side can be shingles, which is best treated early.", when: (a) => y(a, "band") },
      { level: "today", why: "A red, hot, spreading area can be a skin infection that needs antibiotics.", when: (a) => y(a, "hot") },
      { level: "today", why: "A rash with a fever should be seen today.", when: (a) => y(a, "fever") },
      { level: "today", why: "A rash after a new medicine: ask a doctor or pharmacist today before the next dose.", when: (a) => y(a, "new") && sevOver(a) },
      { level: "soon", why: "A rash that lasts more than 2 weeks, or keeps coming back, is worth seeing a doctor about.", when: (a) => a.dur === "long" },
    ],
    causes: [
      { name: "Allergic or contact reaction", plain: "A red, itchy rash after a new soap, cream, food, plant or medicine.", when: (a) => y(a, "new") || !y(a, "night") },
      { name: "Eczema", plain: "Dry, itchy, scaly patches that come and go, often in the folds of the elbows and knees.", when: (a) => !y(a, "new") && !y(a, "fever") },
      { name: "Fungal infection (ringworm)", plain: "A round, scaly, itchy patch with a clear centre. Very common, and easy to treat.", when: (a) => !y(a, "fever") && !y(a, "night") },
      { name: "Scabies", plain: "Intense itch, worse at night, between the fingers and on the waist, spreading to family.", when: (a) => y(a, "night") },
      { name: "Heat rash", plain: "Tiny itchy bumps in hot weather where clothes are tight.", when: (a) => a.dur !== "long" && !y(a, "fever") },
      { name: "Viral illness, chickenpox or measles", plain: "A rash with fever and tiredness, often in children.", when: (a) => y(a, "fever") },
      { name: "Shingles", plain: "Painful blisters in a strip on one side, often after burning or tingling.", when: (a) => y(a, "band") },
    ],
    home: ["Don't scratch. Keep nails short, and use a cool damp cloth.", "Use a gentle, unscented soap and a plain moisturiser.", "Stop any new soap or cream you suspect.", "Don't use steroid creams or herbal mixtures on the face or on children without advice."],
    watch: ["Swelling of the lips, tongue or face, or trouble breathing", "Spots that don't fade when pressed", "Fever with the rash", "Blisters in the mouth or eyes", "A red area that spreads fast"],
    tell: ["When it started and where, and whether it spreads", "New medicines, foods or products in the last 2 weeks", "Whether others at home have it too"],
  },
  {
    id: "mood", label: "Low mood, worry or stress", icon: "mind", tools: ["calm-kit", "mood-steps", "bench"],
    words: ["anxi", "depress", "sad", "stress", "worr", "panic", "sleep", "low mood", "lonely", "overthinking", "sorrow", "cannot sleep", "sleepless", "no joy"],
    qs: [
      yn("harm", "Are there thoughts of ending life or hurting oneself?"),
      yn("voices", "Is the person hearing or seeing things others don't, or feeling that people are against them?"),
      yn("low", "For 2 weeks or more: low, empty or no interest in things, with poor sleep or appetite?"),
      yn("panic", "Are there sudden attacks of a racing heart, sweating and fear?"),
      yn("alcohol", "Is alcohol or drugs being used to cope?"),
      yn("baby", "Was there a baby in the last year?", undefined, (a, c) => c.sex === "female" && c.band === "adult"),
    ],
    rules: [
      { level: "emergency", why: "Thoughts of ending a life need support right now. Please stay with someone and get help.", when: (a) => y(a, "harm") },
      { level: "today", why: "Hearing or seeing things that others can't should be assessed today.", when: (a) => y(a, "voices") },
      { level: "today", why: "Severe distress that stops normal life should be talked about with a professional today.", when: (a) => a.sev === "severe" },
      { level: "soon", why: "Low mood for 2 weeks or more is depression, a real and treatable illness.", when: (a) => y(a, "low") },
      { level: "soon", why: "Using alcohol or drugs to cope is worth getting help with.", when: (a) => y(a, "alcohol") },
      { level: "soon", why: "Low mood after a baby (postnatal depression) is common and treatable.", when: (a) => y(a, "baby") && (y(a, "low") || sevOver(a)) },
      { level: "soon", why: "Panic attacks that keep happening are treatable.", when: (a) => y(a, "panic") && a.dur !== "today" },
    ],
    causes: [
      { name: "Stress or burnout", plain: "Heavy pressure from money, work, family or health makes anyone low, tense and tired.", when: (a) => !y(a, "low") },
      { name: "Depression", plain: "A low mood or loss of interest for 2 weeks or more. It is an illness, not weakness, and it responds well to treatment.", when: (a) => y(a, "low") },
      { name: "Anxiety or panic", plain: "Constant worry, or sudden attacks with a racing heart and fear.", when: (a) => y(a, "panic") || !y(a, "low") },
      { name: "Grief or a big life change", plain: "Loss, a break-up, job loss or illness can bring heavy sadness that needs time and support.", when: (a) => a.dur !== "long" },
      { name: "A physical cause", plain: "Anaemia, thyroid problems and some medicines can make you feel low or anxious. A simple blood test can rule these out.", when: (a) => a.dur === "week" || a.dur === "long" },
      { name: "Postnatal depression", plain: "Sadness, worry or a lack of bonding after birth.", when: (a) => y(a, "baby") },
    ],
    home: ["Tell one person you trust how you feel. You don't need to carry it alone.", "Try slow breathing: in for 4, out for 6, for 2 minutes. The Calm Kit has more.", "Keep a routine: sleep and wake at the same time, eat, and take a short walk in daylight.", "Cut back on alcohol and caffeine."],
    watch: ["Any thoughts of ending life or self-harm", "Hearing or seeing things others don't", "Not eating, not sleeping, or not leaving the bed for days", "Using alcohol or drugs more to cope"],
    tell: ["How long it has lasted, and what changed before it began", "Sleep, appetite and energy", "Any medicines, alcohol or drug use"],
  },
];

export const symptomById = (id: string) => SYMPTOMS.find((s) => s.id === id) ?? null;

/* ------------------------------------------------------------------ Finding a symptom from words */

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();

/** Symptoms that match what someone typed, best first. Plain word matching, no AI. */
export function findSymptoms(text: string): Symptom[] {
  const t = norm(text);
  if (t.length < 2) return [];
  return SYMPTOMS
    .map((s) => ({ s, score: s.words.reduce((n, w) => n + (t.includes(w) ? w.length : 0), 0) + (s.label.toLowerCase().includes(t) ? 3 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.s);
}

/* ------------------------------------------------------------------ The questions to ask, in order */

/** All the questions for a symptom that apply right now, given what has been answered. */
export function questionsFor(s: Symptom, a: Answers, c: Ctx): Question[] {
  return [DURATION, SEVERITY, ...s.qs].filter((q) => !q.when || q.when(a, c));
}

/** Only the answers to questions that apply (so an answer changed earlier can't leave stale ones behind). */
export function liveAnswers(s: Symptom, a: Answers, c: Ctx): Answers {
  const out: Answers = {};
  // Walk in order: a question's answer counts only if it is currently asked.
  for (const q of [DURATION, SEVERITY, ...s.qs]) {
    if ((!q.when || q.when(out, c)) && a[q.id] !== undefined) out[q.id] = a[q.id];
  }
  return out;
}

/* ------------------------------------------------------------------ The result */

export function triage(s: Symptom, answers: Answers, c: Ctx): Result {
  const a = liveAnswers(s, answers, c);
  const hits: { level: Level; why: string }[] = [];
  const add = (level: Level, why: string, cond: boolean) => { if (cond) hits.push({ level, why }); };

  // Rules that apply to every symptom.
  add("today", "It is bad enough to stop normal activities.", a.sev === "severe");
  add("soon", "It has lasted more than 2 weeks.", a.dur === "long");
  add("soon", "A moderate problem that has lasted more than a week should be checked.", a.dur === "week" && sevOver(a));
  add("today", "Babies under 3 months can get very unwell very quickly.", c.band === "baby");
  for (const r of s.rules) if (r.when(a, c)) hits.push({ level: r.level, why: r.why });

  let level: Level = "home";
  for (const h of hits) if (rank(h.level) > rank(level)) level = h.level;

  const seen = new Set<string>();
  const reasons = hits
    .filter((h) => (level === "home" ? false : rank(h.level) >= (level === "emergency" ? rank("emergency") : rank("soon"))))
    .sort((x, z) => rank(z.level) - rank(x.level))
    .filter((h) => (seen.has(h.why) ? false : (seen.add(h.why), true)))
    .map((h) => h.why)
    .slice(0, 4);

  const matched = s.causes.filter((x) => !x.when || x.when(a, c));
  const causes = (matched.length ? matched : s.causes.slice(0, 2)).slice(0, 4).map(({ name, plain }) => ({ name, plain }));
  const common = ["Any long-term conditions and all the medicines taken, including herbal ones", "Age, and whether there could be a pregnancy"];
  const now = level === "emergency" ? EMERGENCY_NOW
    : level === "today" ? ["Book to see a doctor today, or go to a clinic or hospital this afternoon.", "Don't wait to see if it gets better by itself.", ...s.home.slice(0, 2), "If it gets worse, go to the emergency room."]
    : level === "soon" ? ["Book to see a doctor in the next few days. Sooner if it gets worse.", ...s.home]
    : s.home;
  return {
    level, reasons, causes, now,
    watch: level === "emergency" ? [] : s.watch,
    tell: [...s.tell, ...common],
    tools: s.tools ?? [],
  };
}

export const LEVEL_TEXT: Record<Level, { title: string; sub: string }> = {
  emergency: { title: "Get emergency care now", sub: "Don't wait. Call 112 or go to the nearest hospital." },
  today: { title: "See a doctor today", sub: "This shouldn't wait for more than a day." },
  soon: { title: "See a doctor in the next few days", sub: "It doesn't look like an emergency, but it is worth a proper check." },
  home: { title: "Home care looks reasonable", sub: "Based on your answers, this can usually be looked after at home. Watch for the signs below." },
};

/** A short text the person can send to a doctor. */
export function summaryText(s: Symptom, answers: Answers, c: Ctx, r: Result, who: string): string {
  const a = liveAnswers(s, answers, c);
  const qs = questionsFor(s, a, c);
  const lines = qs.filter((q) => a[q.id] !== undefined && !(q.options === Y && a[q.id] === "no")).map((q) => {
    const picked = (a[q.id] ?? "").split(",");
    const lab = q.options.filter((o) => picked.includes(o.v)).map((o) => o.label);
    return `- ${q.text.replace(/\?$/, "")}: ${lab.length ? lab.join(", ") : a[q.id]}`;
  });
  return [`Symptom check for ${who}: ${s.label}`, `Age group: ${AGE_BANDS.find((b) => b.value === c.band)?.label}`,
    c.conds.length ? `Conditions: ${c.conds.map((x) => CONDITIONS.find((d) => d.value === x)?.label).join(", ")}` : "", c.pregnant ? "Could be pregnant: yes" : "",
    "", ...lines, "", `Guide result: ${LEVEL_TEXT[r.level].title}`, "(A guide from Poveon's Symptom Check, not a diagnosis.)"].filter((l, i, all) => l !== "" || all[i - 1] !== "").join("\n");
}
