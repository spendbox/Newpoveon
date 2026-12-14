/**
 * Every Poveon tool in one list: what it's for, how long it takes, why it works (with the source),
 * and whether it is free or part of Plus (an active plan).
 *
 * access:
 *  - "free":    everything in the tool is free.
 *  - "preview": the start is free (named in `freePart`); the rest needs Plus.
 *  - "plus":    needs Plus (a short preview of what's inside is shown).
 * Plus is only enforced when features.toolsPaywall is on (see src/config/site.ts).
 */
import type { IconName } from "@/components/icons";

export type ToolNeed = "start" | "stress" | "sleep" | "heart" | "food" | "habits" | "family" | "ears";
export type ToolAccess = "free" | "preview" | "plus";

export interface Tool {
  slug: string;
  name: string;
  /** One line on the card. */
  tagline: string;
  need: ToolNeed;
  icon: IconName;
  /** Card tint (CSS colour) and icon colour. */
  tint: string;
  ink: string;
  time: string;
  access: ToolAccess;
  /** For "preview": what's free. */
  freePart?: string;
  /** Why it works, in plain words, with the source named. */
  why: string;
  source: string;
  /** Can be used for a family member too (asks "Who is this for?" first). Otherwise it's for you. */
  forOthers?: boolean;
  /** Shown in the list as "Coming soon"; the page explains it isn't ready yet. */
  comingSoon?: boolean;
}

export const NEEDS: { id: ToolNeed; title: string; sub: string }[] = [
  { id: "start", title: "Start here", sub: "Tell us what you are dealing with and get a plan." },
  { id: "stress", title: "Stress and mood", sub: "Calm down now, and feel better over weeks." },
  { id: "sleep", title: "Sleep", sub: "Fall asleep faster and wake up rested." },
  { id: "heart", title: "Heart and blood pressure", sub: "Know your real numbers and bring them down." },
  { id: "food", title: "Food, sugar and lab results", sub: "Make sense of what you eat and what your tests say." },
  { id: "ears", title: "Ringing in the ears", sub: "Calm the noise and take back your attention." },
  { id: "habits", title: "Daily habits", sub: "Small steps, every day, that add up." },
  { id: "family", title: "Family", sub: "Look after the people you love, even from far away." },
];

export const TOOLS: Tool[] = [
  {
    slug: "challenges", name: "My Health Challenges", tagline: "Tell us what you're dealing with. Get a plan for each.", need: "start", icon: "clipboard",
    tint: "#E3F2EC", ink: "#136F58", time: "1 min", access: "free", forOthers: false,
    why: "Search for the health problems you or your family face, from high blood pressure and diabetes to sexual health and the cost of medicine, and add them to your list. Each one has a plain-language card: what to do first, what is going on, when to get urgent help, how to spend less, and what to tell the doctor.",
    source: "Each card names its sources, such as WHO, NICE, ESH and ADA guidelines. Cards are being reviewed by doctors.",
  },
  {
    slug: "calm-meter", name: "Calm Meter", tagline: "See your heart slow down in 3 minutes.", need: "stress", icon: "heart",
    tint: "#FFECE6", ink: "#C2410C", time: "3 min", access: "free",
    why: "Slow breathing, about 6 breaths a minute, calms the body's stress response. Measuring your pulse before and after lets you see it work.",
    source: "Zaccaro A, et al. Front Hum Neurosci 2018 (systematic review of slow breathing).",
  },
  {
    slug: "calm-kit", name: "Calm Kit", tagline: "Four quick ways to calm down, right now.", need: "stress", icon: "wind",
    tint: "#E3F2EC", ink: "#136F58", time: "1–5 min", access: "free",
    why: "Paced breathing, the 'cyclic sigh', 5-4-3-2-1 grounding and a quick body scan come from proven stress programmes. Worry time comes from CBT for worry.",
    source: "Balban MY, et al. Cell Rep Med 2023 (cyclic sighing); WHO 'Doing What Matters in Times of Stress' 2020.",
  },
  {
    slug: "bench", name: "The Bench", tagline: "Untangle one problem, one small step at a time.", need: "stress", icon: "bench",
    tint: "#FFF5DB", ink: "#7A4A00", time: "5 min", access: "free",
    why: "Problem-solving therapy: name the problem, pick one, list options, choose one small step, then check back. Delivered by trained lay workers on a bench in Zimbabwe, it greatly reduced depression.",
    source: "Chibanda D, et al. JAMA 2016 (Friendship Bench trial).",
  },
  {
    slug: "mood-steps", name: "Mood Steps", tagline: "A 4-week plan to lift low mood, with your score tracked.", need: "stress", icon: "sun",
    tint: "#FFF5DB", ink: "#7A4A00", time: "4 weeks", access: "preview", freePart: "Week 1",
    why: "Behavioural activation: plan small activities you enjoy or care about, then notice your mood. It worked as well as full CBT. A short check every 2 weeks shows your progress.",
    source: "Richards DA, et al. Lancet 2016 (COBRA trial); PHQ-9 (Kroenke 2001).",
  },
  {
    slug: "go-slow", name: "Go-Slow Calm", tagline: "Short audio for traffic. Arrive calmer.", need: "stress", icon: "car",
    tint: "#EFEDFE", ink: "#4B3FC2", time: "2–4 min", access: "free",
    why: "Slow breathing and relaxing tense muscles lower stress. These tracks guide you through both, eyes open, made for sitting in traffic.",
    source: "Jacobson E, progressive relaxation; Zaccaro A, et al. 2018.",
  },
  {
    slug: "tinnitus", name: "Tinnitus Relief", tagline: "6 weeks of CBT to calm ringing in the ears.", need: "ears", icon: "ear",
    tint: "#E6F0FB", ink: "#1F5FA8", time: "6 weeks", access: "preview", freePart: "The bother check, calming sounds and week 1",
    why: "CBT for tinnitus: learn how the sound works, relax your body, answer worrying thoughts and practise moving your attention, with calming sounds to soften the ringing. It has the best evidence for making tinnitus bother you less, and doctors recommend it.",
    source: "NICE guideline NG155, Tinnitus, 2020; Fuller T, et al. Cochrane review 2020.",
  },
  {
    slug: "sleep-reset", name: "Sleep Reset", tagline: "6 weeks to fall asleep faster and stay asleep.", need: "sleep", icon: "moon",
    tint: "#EFEDFE", ink: "#4B3FC2", time: "6 weeks", access: "preview", freePart: "Your sleep diary and week 1",
    why: "CBT for insomnia: a sleep diary, a set sleep window that grows as your sleep gets better, and a few simple rules. Doctors recommend it before sleeping pills.",
    source: "Qaseem A, et al. American College of Physicians guideline, Ann Intern Med 2016.",
  },
  {
    slug: "bp-week", name: "BP Week", tagline: "Your true blood pressure, in 7 days.", need: "heart", icon: "gauge",
    tint: "#FFECE6", ink: "#C2410C", time: "2 min a day, 7 days", access: "preview", forOthers: true, freePart: "Logging your readings",
    why: "One reading at a clinic can be misleading. Two readings morning and evening for 7 days, skipping day 1, gives your true average. Sharing home readings with a doctor lowers blood pressure.",
    source: "ESH 2023 hypertension guideline; McManus RJ, et al. Lancet 2018 (TASMINH4).",
  },
  {
    slug: "heart-rewind", name: "Heart Age Rewind", tagline: "See how much younger your heart could be.", need: "heart", icon: "refresh",
    tint: "#FFECE6", ink: "#C2410C", time: "1 min", access: "free", forOthers: true,
    why: "Uses the same WHO heart risk model as your Poveon check. Move the sliders to see how each change would lower your heart age.",
    source: "WHO CVD Risk Chart Working Group. Lancet Glob Health 2019.",
  },
  {
    slug: "naija-plate", name: "Food Monitor", tagline: "Build a better plate, with the food you already eat.", comingSoon: true, need: "food", icon: "veg",
    tint: "#E3F2EC", ink: "#136F58", time: "1 min a meal", access: "preview", forOthers: true, freePart: "Building your plate",
    why: "The 'half plate' method: half vegetables, a quarter protein, a quarter starch. It helps control blood sugar and weight without counting calories. Cutting seasoning cubes cuts salt.",
    source: "American Diabetes Association Diabetes Plate Method; WHO salt guideline (under 5 g a day).",
  },
  {
    slug: "lab-explainer", name: "Lab Explainer", tagline: "Your lab results, in plain English.", need: "food", icon: "flask",
    tint: "#EFEDFE", ink: "#4B3FC2", time: "2 min", access: "preview", forOthers: true, freePart: "Typing in your results",
    why: "Each result is explained against the usual adult range, with what it means and what to do next. Keep your results to see them change over time.",
    source: "Ranges from WHO, ADA Standards of Care 2025 and KDIGO 2024.",
  },
  {
    slug: "quit-coach", name: "Quit Coach", tagline: "Stop smoking, with help for every craving.", need: "habits", icon: "smoke",
    tint: "#FDE9E4", ink: "#9A2E14", time: "4 weeks", access: "preview", freePart: "Your quit date and the craving helper",
    why: "A quit date, daily support messages and help in the moment of a craving. Text-message support doubled quit rates in a large trial. Cravings usually pass in 5 to 10 minutes.",
    source: "Free C, et al. Lancet 2011 (txt2stop); WHO tobacco cessation guidance.",
  },
  {
    slug: "morning", name: "Morning Check-in", tagline: "3 taps, then your 2-minute plan for today.", need: "habits", icon: "sun",
    tint: "#FFF5DB", ink: "#7A4A00", time: "30 sec", access: "free",
    why: "Checking in on sleep, mood and energy each morning, then doing one small thing, builds a habit. Habits take about 66 days, so missed days are forgiven.",
    source: "Lally P, et al. Eur J Soc Psychol 2010; Gollwitzer PM, implementation intentions.",
  },
  {
    slug: "family-watch", name: "Family Watch", tagline: "Mum's blood pressure, seen by everyone who cares.", need: "family", icon: "family",
    tint: "#E3F2EC", ink: "#136F58", time: "1 min a reading", access: "plus",
    why: "Regular home readings of blood pressure and sugar catch problems early. Sharing them with family means someone notices, wherever they live.",
    source: "ESH 2023 (home monitoring); ADA Standards of Care 2025 (glucose monitoring).",
  },
  {
    slug: "genotype", name: "Genotype Match", tagline: "What two genotypes mean for your children.", need: "family", icon: "dna",
    tint: "#EFEDFE", ink: "#4B3FC2", time: "30 sec", access: "free",
    why: "Each parent passes one of their two genes to each child. This shows the chance of each genotype in every pregnancy, so couples can plan with the facts.",
    source: "Mendelian inheritance; WHO sickle cell disease fact sheet.",
  },
];

/** Tools people can use now (not "coming soon"). */
export const READY_TOOLS = TOOLS.filter((t) => !t.comingSoon);

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug) ?? null;
