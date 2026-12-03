/**
 * The friendly guide who walks people through the check, so it feels like a chat, not a form.
 *
 * Rules:
 * - Official questions (WHO-5, PHQ, GAD, AUDIT-C, STOP-Bang, FINDRISC) keep their exact wording;
 *   the guide only talks AROUND them.
 * - Replies are warm and never judge, scare or mention risk. Weight, mood, worry and medical
 *   history get a calm "thanks", never cheering or worry.
 */
import type { AnswerValue } from "./questions";

export const GUIDE_NAME = "Pove";

/** A first name, cleaned up: letters only, capitalised, at most 20 characters. */
export function cleanName(raw: string): string {
  const first = raw.trim().split(/\s+/)[0] ?? "";
  const letters = first.replace(/[^\p{L}'-]/gu, "").slice(0, 20);
  return letters ? letters[0].toUpperCase() + letters.slice(1) : "";
}

/** What the guide says before a question (keyed by the first question on the screen). */
export function leadIn(id: string, name?: string): string | null {
  switch (id) {
    case "dob": return name ? `Hi ${name}! Let's start with the easy stuff.` : "Let's start with the easy stuff.";
    case "sex": return "So we get the maths right for you:";
    case "height": return "A rough guess is perfectly fine here.";
    case "waist": return "This one helps with your heart and blood sugar.";
    case "cvd_history": return "Now a few about your heart. Take your time.";
    case "smoking": return "Quick one. No judgement here.";
    case "bp_known": return "Next up, blood pressure.";
    case "bp": return "If you saved it on your phone or a card, check there.";
    case "told_high_bp": return "Almost done with the heart part.";
    case "diabetes_dx": return "Now a few about blood sugar.";
    case "family_diabetes": return "Think of parents, brothers, sisters, grandparents…";
    case "veg_daily": return "Food time! 🍲";
    case "kidney_conditions": return "Your kidneys work hard for you. Just two quick ones.";
    case "active_daily": return "Let's talk about moving. Walking counts!";
    case "sleep_hours": return "Now the good part: sleep 😴";
    case "snore": return "Be honest, has anyone complained? 😄";
    case "drinks": return "No judgement, just the facts.";
    case "audit1": return "A few quick ones about drinking.";
    case "who1": return name ? `Now, how you've been feeling, ${name}. There are no wrong answers.` : "Now, how you've been feeling. There are no wrong answers.";
    case "phq1": return "Thanks for sticking with me. These are about your mood.";
    case "gad1": return "Nearly there!";
    case "checks": return "Last one! 🎉";
    default: return null;
  }
}

const THANKS = "Thanks for sharing that.";

/** What the guide says back after an answer. Null when a reply would feel forced. */
export function reaction(id: string, v: AnswerValue | undefined, name?: string): string | null {
  if (v === undefined) return null;
  switch (id) {
    case "dob": return name ? `Lovely to meet you, ${name}!` : "Lovely, thanks!";
    case "sex": return "Got it.";
    case "height": case "weight": case "waist": return "Thanks, that helps a lot.";
    case "cvd_history": return v === "yes" ? "Thanks for telling me. I'll keep that in mind." : "Good to know.";
    case "smoking": return v === "never" ? "Your lungs say thank you 🫁" : v === "former" ? "Quitting is huge. Well done 👏" : "Thanks for being honest.";
    case "bp_known": return v === "yes" ? "Nice, not everyone knows theirs." : "That's okay, most people don't. We'll show you how to check it.";
    case "bp": return "Thanks, that's really useful.";
    case "told_high_bp": case "bp_meds": case "high_sugar": case "kidney_conditions": case "family_kidney": return "Got it, thanks.";
    case "diabetes_dx": return v === "yes" ? "Thanks for telling me. We'll keep it in mind." : "Okay, noted.";
    case "family_diabetes": return "Thanks, family history helps a lot.";
    case "veg_daily": return v === "yes" ? "Your body says thank you 🥬" : "No wahala, we'll find easy swaps you'll enjoy.";
    case "active_daily": return v === "yes" ? "Look at you! 💪" : "That's okay. Small steps count.";
    case "active_days": return v === "5+" ? "Brilliant, keep it up!" : v === "2-4" ? "Nice, that's a solid start." : "No problem, we'll find ways that fit your day.";
    case "sleep_hours": return v === "7-9" ? "Nice, 7 to 9 hours is the sweet spot 😴" : v === "lt6" ? "Busy nights! We'll help you rest better." : v === "6-7" ? "Pretty good going." : "Plenty of rest, nice.";
    case "snore": return v === "no" ? "Lucky you, and whoever sleeps next to you 😄" : v === "unsure" ? "Fair enough, hard to tell when you're asleep!" : "Thanks. Lots of people do.";
    case "tired": case "observed": case "neck": return "Got it.";
    case "drinks": return v === "no" ? "Noted, thanks." : "Thanks. Just a few quick ones about that.";
    case "audit1": case "audit2": case "audit3": return "Got it, thanks.";
    case "checks": case "checks_women": return name ? `All done, ${name}!` : "All done!";
    default:
      // Feelings, mood and worry: always the same calm thanks.
      if (/^(who|phq|gad)\d$/.test(id)) return THANKS;
      return null;
  }
}
