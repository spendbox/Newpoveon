/**
 * The ONE smart questionnaire. Shared questions are asked once and reused by every score.
 * Validated-tool items (PHQ, GAD, AUDIT-C, STOP-Bang, FINDRISC) keep their published wording;
 * only the friendly screen headers around them are ours.
 */
import type { IconName } from "@/components/icons";
import { inChapterOrder } from "./chapters";
import type { IllustrationName } from "@/components/illustrations";

export type BpValue = { sbp: number; dbp: number };
export type AnswerValue = string | number | string[] | BpValue;
export type Answers = Record<string, AnswerValue>;

export type Topic =
  | "About you"
  | "Wellbeing"
  | "Your body"
  | "Your heart"
  | "Blood sugar"
  | "Kidneys"
  | "Moving"
  | "Sleep"
  | "Alcohol"
  | "Mood"
  | "Worry"
  | "Check-ups"
  | "Cancer checks";

export interface Option {
  value: string;
  label: string;
  icon?: IconName;
}

interface Base {
  id: string;
  topic: Topic;
  title: string;
  help?: string;
  illustration: IllustrationName;
  /** Section gate: when this returns false the question is skipped. */
  showIf?: (a: Answers) => boolean;
  /** Questions with the same group that come one after another share one screen. */
  group?: string;
}
export interface ChoiceQuestion extends Base {
  kind: "choice";
  options: Option[];
  layout?: "grid" | "rows";
}
export interface MultiQuestion extends Base {
  kind: "multi";
  options: Option[];
  /** Selecting this value clears the others. */
  noneValue?: string;
}
export interface NumberQuestion extends Base {
  kind: "number";
  unit: string;
  min: number;
  max: number;
  placeholder?: string;
  /** Lets people say they don't know (stored as "unknown"). */
  skipLabel?: string;
  /** Height can also be typed in feet and inches. */
  feetInches?: boolean;
}
export interface BpQuestion extends Base {
  kind: "bp";
}
/** Date of birth, stored as "YYYY-MM-DD". Age is worked out from it every time, so it never goes stale. */
export interface DobQuestion extends Base {
  kind: "dob";
  minAge: number;
  maxAge: number;
}
export type Question = ChoiceQuestion | MultiQuestion | NumberQuestion | BpQuestion | DobQuestion;

const yesNo: Option[] = [
  { value: "yes", label: "Yes", icon: "thumbUp" },
  { value: "no", label: "No", icon: "thumbDown" },
];
const yesNoUnsure: Option[] = [...yesNo, { value: "unsure", label: "Not sure", icon: "question" }];

/** PHQ / GAD response scale (published wording). */
export const FREQ_OPTIONS: Option[] = [
  { value: "0", label: "Not at all", icon: "sun" },
  { value: "1", label: "Several days", icon: "partCloud" },
  { value: "2", label: "More than half the days", icon: "cloud" },
  { value: "3", label: "Nearly every day", icon: "rain" },
];

export const num = (a: Answers, id: string): number | null => {
  const v = a[id];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};
export const str = (a: Answers, id: string): string | null => (typeof a[id] === "string" ? (a[id] as string) : null);

/** Full years between a "YYYY-MM-DD" birth date and today (Nigeria time). Null if the date isn't real. */
export function ageFromDob(dob: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const birth = new Date(Date.UTC(y, mo - 1, d));
  if (birth.getUTCFullYear() !== y || birth.getUTCMonth() !== mo - 1 || birth.getUTCDate() !== d) return null;
  const lagos = new Date(today.getTime() + 60 * 60 * 1000); // UTC+1, no daylight saving
  const ty = lagos.getUTCFullYear(), tm = lagos.getUTCMonth() + 1, td = lagos.getUTCDate();
  let age = ty - y;
  if (tm < mo || (tm === mo && td < d)) age--;
  return age;
}

/** The person's age: from their date of birth, or (for answers saved before we asked for it) the age they typed. */
export function ageOf(a: Answers, today?: Date): number | null {
  const dob = str(a, "dob");
  if (dob) return ageFromDob(dob, today);
  return num(a, "age");
}

const female = (a: Answers) => a.sex === "female";
const ageBetween = (a: Answers, lo: number, hi: number) => { const g = ageOf(a); return g !== null && g >= lo && g <= hi; };
/** Lung cancer screening only applies from 50 to 80, to people who have smoked. */
const lungAge = (a: Answers) => (a.smoking === "current" || a.smoking === "former") && ageBetween(a, 50, 80);
const phq2Score = (a: Answers) => Number(a.phq1 ?? 0) + Number(a.phq2 ?? 0);
const gad2Score = (a: Answers) => Number(a.gad1 ?? 0) + Number(a.gad2 ?? 0);
const snores = (a: Answers) => a.snore === "yes" || a.snore === "unsure";
const drinks = (a: Answers) => a.drinks === "yes";

/** WHO-5 response scale (published wording), scored 5 → 0. */
export const WHO5_OPTIONS: Option[] = [
  { value: "5", label: "All of the time" },
  { value: "4", label: "Most of the time" },
  { value: "3", label: "More than half of the time" },
  { value: "2", label: "Less than half of the time" },
  { value: "1", label: "Some of the time" },
  { value: "0", label: "At no time" },
];
const WHO5_STEM = "Over the last two weeks:";

const PHQ_STEM = "Over the last 2 weeks, how often have you been bothered by:";
const GAD_STEM = "Over the last 2 weeks, how often have you been bothered by:";

const ALL_QUESTIONS: Question[] = [
  /* ---------------- About you ---------------- */
  {
    id: "dob", topic: "About you", kind: "dob", title: "What's your date of birth?", minAge: 18, maxAge: 100,
    help: "We use it to work out your age, so your results stay right every time you check.", illustration: "aboutYou",
  },
  {
    id: "sex", topic: "About you", kind: "choice", title: "What sex are you?",
    help: "The heart and diabetes formulas we use are different for men and women.", illustration: "aboutYou",
    options: [{ value: "female", label: "Female", icon: "female" }, { value: "male", label: "Male", icon: "male" }],
  },

  /* ---------------- Wellbeing (WHO-5) ---------------- */
  ...(
    [
      ["who1", "I have felt cheerful and in good spirits"],
      ["who2", "I have felt calm and relaxed"],
      ["who3", "I have felt active and vigorous"],
      ["who4", "I woke up feeling fresh and rested"],
      ["who5", "My daily life has been filled with things that interest me"],
    ] as const
  ).map(([id, title]): Question => ({ id, topic: "Wellbeing", kind: "choice", title, help: WHO5_STEM, illustration: "mood", options: WHO5_OPTIONS, layout: "rows", group: "who5" })),

  /* ---------------- Your body ---------------- */
  { id: "height", topic: "Your body", group: "body", kind: "number", title: "How tall are you?", unit: "cm", min: 120, max: 220, placeholder: "e.g. 170", feetInches: true, illustration: "scale" },
  { id: "weight", topic: "Your body", group: "body", kind: "number", title: "How much do you weigh?", unit: "kg", min: 30, max: 250, placeholder: "e.g. 75", help: "A rough number is fine. Your best guess is better than nothing.", illustration: "scale" },
  {
    id: "waist", topic: "Your body", group: "body", kind: "number", title: "What's your waist size?", unit: "cm", min: 50, max: 200, placeholder: "e.g. 88",
    help: "Measure around your belly, level with your belly button, after breathing out. A tape measure or a piece of string works.",
    skipLabel: "I can't measure it now", illustration: "tape",
  },

  /* ---------------- Your heart ---------------- */
  {
    id: "cvd_history", topic: "Your heart", kind: "choice", title: "Has a doctor ever told you that you had a heart attack or a stroke?",
    illustration: "heartHistory", options: yesNo,
  },
  {
    id: "smoking", topic: "Your heart", kind: "choice", title: "Do you smoke or use tobacco?", help: "Cigarettes, shisha, snuff or chewing tobacco all count.",
    illustration: "lungs",
    options: [
      { value: "never", label: "Never", icon: "leaf" },
      { value: "former", label: "I quit", icon: "trophy" },
      { value: "current", label: "Yes, I do", icon: "smoke" },
    ],
  },
  {
    id: "bp_known", topic: "Your heart", kind: "choice", title: "Do you know your blood pressure numbers?",
    help: "From a check in the last 12 months, for example 120 over 80.", illustration: "bp",
    options: [
      { value: "yes", label: "Yes, I know them", icon: "gauge" },
      { value: "no", label: "No, I don't", icon: "question" },
    ],
    layout: "rows",
  },
  { id: "bp", topic: "Your heart", kind: "bp", title: "What was your last reading?", help: "The top number is systolic, the bottom is diastolic.", illustration: "bp", showIf: (a) => a.bp_known === "yes" },
  {
    id: "told_high_bp", topic: "Your heart", kind: "choice", title: "Do you have, or are you being treated for, high blood pressure?",
    illustration: "bp", options: yesNoUnsure,
  },
  {
    id: "bp_meds", topic: "Your heart", kind: "choice", title: "Have you ever taken medication for high blood pressure on a regular basis?",
    illustration: "bp", options: yesNo,
  },

  /* ---------------- Blood sugar ---------------- */
  {
    id: "diabetes_dx", topic: "Blood sugar", kind: "choice", title: "Has a doctor told you that you have diabetes?",
    illustration: "sugar", options: yesNo,
  },
  {
    id: "high_sugar", topic: "Blood sugar", kind: "choice",
    title: "Have you ever been found to have high blood sugar?",
    help: "For example in a health check, during an illness or during pregnancy.",
    illustration: "sugar", options: yesNo, showIf: (a) => a.diabetes_dx !== "yes",
  },
  {
    id: "family_diabetes", topic: "Blood sugar", kind: "choice", title: "Has anyone in your family had diabetes?",
    illustration: "family", showIf: (a) => a.diabetes_dx !== "yes", layout: "rows",
    options: [
      { value: "none", label: "No", icon: "thumbDown" },
      { value: "second", label: "Yes: grandparent, aunt, uncle or first cousin", icon: "family" },
      { value: "first", label: "Yes: parent, brother, sister or my own child", icon: "family" },
    ],
  },
  {
    id: "veg_daily", topic: "Blood sugar", kind: "choice", title: "How often do you eat vegetables, fruit or berries?",
    illustration: "veg", showIf: (a) => a.diabetes_dx !== "yes",
    options: [
      { value: "yes", label: "Every day", icon: "veg" },
      { value: "no", label: "Not every day", icon: "calendar" },
    ],
  },

  /* ---------------- Kidneys (SCORED) ---------------- */
  {
    id: "kidney_conditions", topic: "Kidneys", kind: "multi", title: "Has a doctor ever told you that you have any of these?",
    help: "Tap all that apply. These help us check your kidneys.", illustration: "heartHistory", noneValue: "none",
    options: [
      { value: "anaemia", label: "Anaemia (low blood)", icon: "drop" },
      { value: "protein", label: "Protein in your urine", icon: "flask" },
      { value: "heart_failure", label: "Heart failure", icon: "heart" },
      { value: "pvd", label: "Poor circulation in your legs", icon: "walk" },
      { value: "sickle", label: "Sickle cell disease (SS or SC)", icon: "dna" },
      { value: "ckd", label: "Kidney disease", icon: "shield" },
      { value: "none", label: "None of these", icon: "question" },
    ],
  },
  {
    id: "family_kidney", topic: "Kidneys", kind: "choice", title: "Has anyone in your close family had kidney failure or needed dialysis?",
    help: "A parent, brother, sister or child.", illustration: "family", options: yesNoUnsure,
  },

  /* ---------------- Moving ---------------- */
  {
    id: "active_daily", topic: "Moving", kind: "choice",
    title: "Do you usually have at least 30 minutes of physical activity every day?",
    help: "At work or in your free time. Walking to the market counts.", illustration: "moving", options: yesNo,
  },
  {
    id: "active_days", topic: "Moving", kind: "choice", title: "In a usual week, on how many days do you move briskly for 30 minutes or more?",
    help: "Brisk means you breathe faster but can still talk.", illustration: "moving",
    options: [
      { value: "0-1", label: "0–1 days", icon: "couch" },
      { value: "2-4", label: "2–4 days", icon: "walk" },
      { value: "5+", label: "5 or more", icon: "run" },
    ],
  },

  /* ---------------- Sleep ---------------- */
  {
    id: "sleep_hours", topic: "Sleep", kind: "choice", title: "How many hours do you usually sleep at night?", illustration: "sleep",
    options: [
      { value: "lt6", label: "Under 6", icon: "moon" },
      { value: "6-7", label: "6 to 7", icon: "moon" },
      { value: "7-9", label: "7 to 9", icon: "moon" },
      { value: "gt9", label: "Over 9", icon: "moon" },
    ],
  },
  {
    id: "snore", topic: "Sleep", kind: "choice", title: "Do you snore loudly?",
    help: "Louder than talking, or loud enough to be heard through a closed door.", illustration: "sleep", options: yesNoUnsure,
  },
  { id: "tired", topic: "Sleep", kind: "choice", title: "Do you often feel tired, fatigued or sleepy during the daytime?", illustration: "sleep", options: yesNo, showIf: snores },
  { id: "observed", topic: "Sleep", kind: "choice", title: "Has anyone seen you stop breathing or choking or gasping during your sleep?", illustration: "sleep", options: yesNoUnsure, showIf: snores },
  {
    id: "neck", topic: "Sleep", kind: "choice", title: "Is your neck size more than 40 cm (about 16 inches)?",
    help: "Measure around your neck, or check your shirt collar size.", illustration: "tape", options: yesNoUnsure, showIf: snores,
  },

  /* ---------------- Alcohol (AUDIT-C) ---------------- */
  { id: "drinks", topic: "Alcohol", kind: "choice", title: "Do you drink alcohol?", help: "Beer, wine, spirits, palm wine or local gin all count.", illustration: "drink", options: yesNo },
  {
    id: "audit1", topic: "Alcohol", kind: "choice", title: "How often do you have a drink containing alcohol?", illustration: "drink", showIf: drinks, layout: "rows",
    options: [
      { value: "1", label: "Monthly or less" },
      { value: "2", label: "2 to 4 times a month" },
      { value: "3", label: "2 to 3 times a week" },
      { value: "4", label: "4 or more times a week" },
    ],
  },
  {
    id: "audit2", topic: "Alcohol", kind: "choice", title: "How many standard drinks containing alcohol do you have on a typical day?",
    help: "One standard drink is about one small bottle or can of beer (330 ml), one glass of wine, or one tot of spirits. A big bottle of beer (600 ml) is about two.",
    illustration: "drink", showIf: drinks, layout: "rows",
    options: [
      { value: "0", label: "1 or 2" },
      { value: "1", label: "3 or 4" },
      { value: "2", label: "5 or 6" },
      { value: "3", label: "7 to 9" },
      { value: "4", label: "10 or more" },
    ],
  },
  {
    id: "audit3", topic: "Alcohol", kind: "choice", title: "How often do you have six or more drinks on one occasion?", illustration: "drink", showIf: drinks, layout: "rows",
    options: [
      { value: "0", label: "Never" },
      { value: "1", label: "Less than monthly" },
      { value: "2", label: "Monthly" },
      { value: "3", label: "Weekly" },
      { value: "4", label: "Daily or almost daily" },
    ],
  },

  /* ---------------- Mood (PHQ-2 → PHQ-9) ---------------- */
  { id: "phq1", topic: "Mood", group: "freq", kind: "choice", title: "Little interest or pleasure in doing things", help: PHQ_STEM, illustration: "mood", options: FREQ_OPTIONS, layout: "rows" },
  { id: "phq2", topic: "Mood", group: "freq", kind: "choice", title: "Feeling down, depressed, or hopeless", help: PHQ_STEM, illustration: "mood", options: FREQ_OPTIONS, layout: "rows" },
  ...(
    [
      ["phq3", "Trouble falling or staying asleep, or sleeping too much"],
      ["phq4", "Feeling tired or having little energy"],
      ["phq5", "Poor appetite or overeating"],
      ["phq6", "Feeling bad about yourself, or that you are a failure or have let yourself or your family down"],
      ["phq7", "Trouble concentrating on things, such as reading the newspaper or watching television"],
      ["phq8", "Moving or speaking so slowly that other people could have noticed. Or the opposite: being so fidgety or restless that you have been moving around a lot more than usual"],
      ["phq9", "Thoughts that you would be better off dead, or of hurting yourself in some way"],
    ] as const
  ).map(([id, title]): Question => ({
    id, topic: "Mood", kind: "choice", title, help: PHQ_STEM, illustration: "mood", options: FREQ_OPTIONS, layout: "rows", group: "phq",
    showIf: (a) => phq2Score(a) >= 3,
  })),

  /* ---------------- Worry (GAD-2 → GAD-7) ---------------- */
  { id: "gad1", topic: "Worry", group: "freq", kind: "choice", title: "Feeling nervous, anxious, or on edge", help: GAD_STEM, illustration: "calm", options: FREQ_OPTIONS, layout: "rows" },
  { id: "gad2", topic: "Worry", group: "freq", kind: "choice", title: "Not being able to stop or control worrying", help: GAD_STEM, illustration: "calm", options: FREQ_OPTIONS, layout: "rows" },
  ...(
    [
      ["gad3", "Worrying too much about different things"],
      ["gad4", "Trouble relaxing"],
      ["gad5", "Being so restless that it is hard to sit still"],
      ["gad6", "Becoming easily annoyed or irritable"],
      ["gad7", "Feeling afraid, as if something awful might happen"],
    ] as const
  ).map(([id, title]): Question => ({
    id, topic: "Worry", kind: "choice", title, help: GAD_STEM, illustration: "calm", options: FREQ_OPTIONS, layout: "rows", group: "gad",
    showIf: (a) => gad2Score(a) >= 3,
  })),

  /* ---------------- Check-ups (prevention checklist) ---------------- */
  {
    id: "checks", topic: "Check-ups", kind: "multi", title: "Which of these have you already had?", help: "Tap all that apply.",
    illustration: "checklist", noneValue: "none",
    options: [
      { value: "bp_year", label: "Blood pressure check in the last year", icon: "gauge" },
      { value: "sugar_3y", label: "Blood sugar test in the last 3 years", icon: "drop" },
      { value: "hepb", label: "Hepatitis B test", icon: "shield" },
      { value: "genotype", label: "I know my genotype", icon: "dna" },
      { value: "none", label: "None of these", icon: "question" },
    ],
  },
  {
    id: "checks_women", topic: "Check-ups", kind: "multi", title: "And which of these women's checks have you had?", help: "Tap all that apply.",
    illustration: "checklist", noneValue: "none", showIf: female,
    options: [
      { value: "cervical", label: "Cervical screening (HPV test, VIA or Pap smear) in the last 5 years", icon: "shield" },
      { value: "mammogram", label: "Mammogram in the last 2 years", icon: "heart" },
      { value: "none", label: "None of these", icon: "question" },
    ],
  },
  /* ---------------- Cancer checks (screening reminders; no score) ---------------- */
  {
    id: "signs", topic: "Cancer checks", kind: "multi", title: "In the last month, have you noticed any of these?",
    help: "Tap any that apply. Most have everyday causes, but they're worth getting checked.", illustration: "doctor", noneValue: "none",
    showIf: (a) => !female(a),
    options: [
      { value: "lump", label: "A new lump or swelling anywhere, such as the breast, armpit, neck or testicle", icon: "alert" },
      { value: "stool_blood", label: "Blood in your poo, or black, tarry poo", icon: "drop" },
      { value: "urine_blood", label: "Blood in your urine", icon: "drop" },
      { value: "weight_loss", label: "Losing weight without trying", icon: "scale" },
      { value: "cough", label: "A cough or hoarse voice for more than 3 weeks, or coughing up blood", icon: "lungs" },
      { value: "swallow", label: "Trouble swallowing, or food sticking on the way down", icon: "alert" },
      { value: "skin", label: "A sore that won't heal, or a mole that's changing", icon: "eye" },
      { value: "urine_flow", label: "Trouble passing urine, a weak flow, or getting up at night to pass urine a lot", icon: "drop" },
      { value: "none", label: "None of these", icon: "check" },
    ],
  },
  {
    id: "signs_women", topic: "Cancer checks", kind: "multi", title: "In the last month, have you noticed any of these?",
    help: "Tap any that apply. Most have everyday causes, but they're worth getting checked.", illustration: "doctor", noneValue: "none",
    showIf: female,
    options: [
      { value: "lump", label: "A new lump or swelling anywhere, such as the breast, armpit, neck or testicle", icon: "alert" },
      { value: "stool_blood", label: "Blood in your poo, or black, tarry poo", icon: "drop" },
      { value: "urine_blood", label: "Blood in your urine", icon: "drop" },
      { value: "weight_loss", label: "Losing weight without trying", icon: "scale" },
      { value: "cough", label: "A cough or hoarse voice for more than 3 weeks, or coughing up blood", icon: "lungs" },
      { value: "swallow", label: "Trouble swallowing, or food sticking on the way down", icon: "alert" },
      { value: "skin", label: "A sore that won't heal, or a mole that's changing", icon: "eye" },
      { value: "bleeding", label: "Bleeding between periods, after sex, or after your periods have stopped", icon: "drop" },
      { value: "none", label: "None of these", icon: "check" },
    ],
  },
  {
    // FHS-7 (Ashton-Prolla et al., BMC Cancer 2009): the seven items keep their published wording.
    // The last two (bowel and prostate cancer in a close relative) are ours, for when screening should start.
    id: "family_cancer", topic: "Cancer checks", kind: "multi", title: "Which of these are true for your family?",
    help: "Tap all that apply. First-degree relatives are your parents, brothers, sisters and children.", illustration: "family", noneValue: "none",
    options: [
      { value: "fhs1", label: "Did any of your first-degree relatives have breast or ovarian cancer?", icon: "family" },
      { value: "fhs2", label: "Did any of your relatives have bilateral breast cancer?", icon: "family" },
      { value: "fhs3", label: "Did any man in your family have breast cancer?", icon: "male" },
      { value: "fhs4", label: "Did any woman in your family have breast and ovarian cancer?", icon: "female" },
      { value: "fhs5", label: "Did any woman in your family have breast cancer before age 50?", icon: "female" },
      { value: "fhs6", label: "Do you have two or more relatives with breast and/or ovarian cancer?", icon: "family" },
      { value: "fhs7", label: "Do you have two or more relatives with breast and/or bowel cancer?", icon: "family" },
      { value: "bowel_first", label: "A parent, brother, sister or child had bowel cancer", icon: "family" },
      { value: "prostate_first", label: "A father or brother had prostate cancer", icon: "male" },
      { value: "none", label: "None of these, as far as I know", icon: "check" },
    ],
  },
  {
    id: "hepb_result", topic: "Cancer checks", kind: "choice", title: "What did your hepatitis B test show?",
    help: "Long-term hepatitis B raises the risk of liver cancer, so it changes which checks you need.", illustration: "checklist",
    showIf: (a) => Array.isArray(a.checks) && a.checks.includes("hepb"),
    options: [
      { value: "negative", label: "Negative: I don't have hepatitis B", icon: "check" },
      { value: "positive", label: "Positive: I have hepatitis B", icon: "shield" },
      { value: "unsure", label: "I'm not sure", icon: "question" },
    ],
  },
  {
    id: "cigs_day", topic: "Cancer checks", kind: "choice", title: "When you smoked the most, about how many cigarettes a day?",
    help: "This tells us if a lung check is worth asking about.", illustration: "lungs", showIf: lungAge,
    options: [
      { value: "lt10", label: "Fewer than 10", icon: "smoke" },
      { value: "10-19", label: "10 to 19", icon: "smoke" },
      { value: "20plus", label: "20 (a pack) or more", icon: "smoke" },
    ],
  },
  {
    id: "smoke_years", topic: "Cancer checks", kind: "choice", title: "For how many years in total have you smoked?", illustration: "lungs", showIf: lungAge,
    options: [
      { value: "lt10", label: "Fewer than 10", icon: "clock" },
      { value: "10-19", label: "10 to 19", icon: "clock" },
      { value: "20-29", label: "20 to 29", icon: "clock" },
      { value: "30plus", label: "30 or more", icon: "clock" },
    ],
  },
  {
    id: "quit_ago", topic: "Cancer checks", kind: "choice", title: "How long ago did you quit?", illustration: "lungs",
    showIf: (a) => lungAge(a) && a.smoking === "former",
    options: [
      { value: "lt15", label: "Less than 15 years ago", icon: "clock" },
      { value: "15plus", label: "15 years ago or more", icon: "trophy" },
    ],
  },
  {
    id: "checks_cancer", topic: "Cancer checks", kind: "multi", title: "Which of these cancer checks have you had?", help: "Tap all that apply.",
    illustration: "checklist", noneValue: "none",
    showIf: (a) => ageBetween(a, 40, 100) || a.hepb_result === "positive",
    options: [
      { value: "bowel", label: "Bowel check: a stool test (FIT) in the last 2 years, or a colonoscopy in the last 10 years", icon: "shield" },
      { value: "psa", label: "PSA blood test for the prostate in the last 2 years", icon: "male" },
      { value: "lung_ct", label: "Low-dose CT scan of the chest in the last year", icon: "lungs" },
      { value: "liver_us", label: "Liver ultrasound in the last 6 months", icon: "flask" },
      { value: "none", label: "None of these", icon: "question" },
    ],
  },
];

/** In chapter order (About you, heart and health, your day, your nights, your mind). See chapters.ts. */
export const QUESTIONS: Question[] = inChapterOrder(ALL_QUESTIONS);

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])) as Record<string, Question>;

/** Questions that apply given the current answers, in order. */
export function visibleQuestions(a: Answers): Question[] {
  return QUESTIONS.filter((q) => !q.showIf || q.showIf(a));
}

/** Remove answers to questions that are no longer shown (e.g. after a gate answer changed). */
export function pruneAnswers(a: Answers): Answers {
  const visible = new Set(visibleQuestions(a).map((q) => q.id));
  return Object.fromEntries(Object.entries(a).filter(([k]) => visible.has(k)));
}

export function isComplete(a: Answers): boolean {
  return visibleQuestions(a).every((q) => a[q.id] !== undefined);
}

/** Validate a single answer against its question (used on the server too). */
export function isValidAnswer(q: Question, v: unknown): boolean {
  switch (q.kind) {
    case "choice":
      return typeof v === "string" && q.options.some((o) => o.value === v);
    case "multi":
      return Array.isArray(v) && v.length > 0 && v.every((x) => q.options.some((o) => o.value === x));
    case "number":
      return (q.skipLabel && v === "unknown") || (typeof v === "number" && v >= q.min && v <= q.max);
    case "dob": {
      if (typeof v !== "string") return false;
      const age = ageFromDob(v);
      return age !== null && age >= q.minAge && age <= q.maxAge;
    }
    case "bp": {
      const b = v as BpValue;
      return !!b && typeof b === "object" && typeof b.sbp === "number" && typeof b.dbp === "number" && b.sbp >= 70 && b.sbp <= 260 && b.dbp >= 40 && b.dbp <= 160 && b.sbp > b.dbp;
    }
  }
}

/** Server-side clean-up: keep only valid answers for visible questions. */
export function sanitizeAnswers(input: unknown): Answers {
  if (!input || typeof input !== "object") return {};
  const raw = input as Record<string, unknown>;
  const out: Answers = {};
  for (const q of QUESTIONS) {
    if (raw[q.id] !== undefined && isValidAnswer(q, raw[q.id])) out[q.id] = raw[q.id] as AnswerValue;
  }
  return pruneAnswers(out);
}
