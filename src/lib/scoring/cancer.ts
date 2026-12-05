/**
 * Cancer screening reminders. No score and no percentage: these say which checks someone is due for,
 * flag warning signs to see a doctor about, and flag a family history worth genetic counselling.
 * Sources are in SCREENING_TOOLS.md.
 */
import type { Answers } from "@/lib/questions";
import type { Reminder } from "./results";
import type { Sex } from "./who-cvd";

const list = (a: Answers, id: string): string[] => (Array.isArray(a[id]) ? (a[id] as string[]) : []);

const SIGN_TEXT: Record<string, string> = {
  lump: "a new lump or swelling", stool_blood: "blood in your poo", urine_blood: "blood in your urine", weight_loss: "weight loss without trying",
  cough: "a long-lasting cough or hoarse voice", swallow: "trouble swallowing", skin: "a sore or mole that's changing",
  urine_flow: "trouble passing urine", bleeding: "unusual vaginal bleeding",
};

/** Pack-years (packs a day × years smoked), from the two answer bands, at their middles. */
export function packYears(a: Answers): number | null {
  const packs = ({ lt10: 0.35, "10-19": 0.75, "20plus": 1.25 } as Record<string, number>)[a.cigs_day as string];
  const years = ({ lt10: 5, "10-19": 15, "20-29": 25, "30plus": 35 } as Record<string, number>)[a.smoke_years as string];
  return packs && years ? packs * years : null;
}

/** FHS-7: any "yes" means referral for genetic counselling (Ashton-Prolla et al., 2009). */
export const fhs7Positive = (a: Answers) => list(a, "family_cancer").some((x) => /^fhs[1-7]$/.test(x));

const joinWords = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export function cancerReminders(a: Answers, age: number, sex: Sex): Reminder[] {
  const r: Reminder[] = [];
  const had = new Set(list(a, "checks_cancer"));
  const family = new Set(list(a, "family_cancer"));

  // Warning signs first: these matter more than any routine screening.
  const signs = [...list(a, "signs"), ...list(a, "signs_women")].filter((x) => x in SIGN_TEXT);
  if (signs.length) {
    r.push({
      id: "cancer_signs", title: "See a doctor about what you've noticed", done: false, urgent: true, href: "/doctor",
      detail: `You mentioned ${joinWords(signs.map((x) => SIGN_TEXT[x]))}. Usually there's an everyday cause, but please see a doctor in the next 2 weeks so it can be checked properly.`,
      source: "NICE NG12 (suspected cancer: recognition and referral)",
    });
  }

  if (fhs7Positive(a)) {
    r.push({
      id: "genetic", title: "Ask about genetic counselling", done: false, href: "/doctor",
      detail: "Your family history of breast, ovarian or bowel cancer is worth talking through with a doctor. You may need checks earlier or more often, or a genetic test.",
      source: "FHS-7 family history screen (Ashton-Prolla et al., BMC Cancer 2009)",
    });
  }

  const bowelFamily = family.has("bowel_first");
  if ((age >= 45 && age <= 75) || (bowelFamily && age >= 40 && age <= 75)) {
    r.push({
      id: "bowel", title: "Bowel cancer check", done: had.has("bowel"), testCode: "bowel-fit",
      detail: bowelFamily
        ? "Because a close relative had bowel cancer, start from 40 (or 10 years younger than they were) and ask a doctor about a colonoscopy."
        : "From 45 to 75: a home stool test (FIT) every 1 to 2 years, or a colonoscopy every 10 years.",
      source: bowelFamily ? "US Multi-Society Task Force on Colorectal Cancer 2017" : "USPSTF 2021 colorectal cancer screening",
    });
  }

  if (sex === "male") {
    const prostateFamily = family.has("prostate_first");
    const from = prostateFamily ? 40 : 45;
    if (age >= from && age <= 69) {
      r.push({
        id: "psa", title: "Talk to a doctor about a PSA test", done: had.has("psa"), testCode: "psa",
        detail: `A blood test for prostate cancer. Black men${prostateFamily ? ", and men whose father or brother had it," : ""} are advised to start the conversation from ${from}. A doctor can explain the pros and cons.`,
        source: "American Cancer Society 2023; USPSTF 2018 (shared decision)",
      });
    }
  }

  const py = packYears(a);
  const stillCounts = a.smoking === "current" || (a.smoking === "former" && a.quit_ago === "lt15");
  if (py !== null && py >= 15 && stillCounts && age >= 50 && age <= 80) {
    r.push({
      id: "lung", title: "Ask about a lung cancer scan", done: had.has("lung_ct"),
      detail: py >= 20
        ? "From what you've told us, you may qualify for a yearly low-dose CT scan of the chest. Ask a doctor."
        : "You may be close to the smoking history where a yearly low-dose CT scan is advised. Ask a doctor whether it's right for you.",
      source: "USPSTF 2021 lung cancer screening (ages 50 to 80, 20 pack-years)",
    });
  }

  if (a.hepb_result === "positive") {
    r.push({
      id: "liver", title: "Liver ultrasound every 6 months", done: had.has("liver_us"), testCode: "liver-ultrasound",
      detail: "With hepatitis B, a liver scan every 6 months helps catch liver cancer early. Please also make sure a doctor is looking after your hepatitis B.",
      source: "WHO 2024 hepatitis B guidelines; AASLD 2023 liver cancer surveillance",
    });
  }
  return r;
}
