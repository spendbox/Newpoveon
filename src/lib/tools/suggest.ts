/**
 * Which tools to suggest for a person, from what we already know about them (their last check,
 * their family record, what they saved in tools). Most useful first, at most `limit`.
 */
import { ageNow, possessive, shortName, type Person } from "./people";
import { toolBySlug } from "./registry";

export interface Suggestion { slug: string; reason: string }

const needsLook = (s?: string) => s === "check" || s === "act";

export function suggestTools(p: Person, today: Date = new Date(), limit = 4): Suggestion[] {
  const me = p.id === "me";
  const f = p.facts, st = p.statuses;
  const age = ageNow(f, today);
  const first = shortName(p.name);
  const your = possessive(p);
  const out: Suggestion[] = [];
  const add = (slug: string, reason: string) => {
    if (!toolBySlug(slug) || toolBySlug(slug)!.comingSoon || out.some((x) => x.slug === slug)) return;
    out.push({ slug, reason });
  };
  const adult = age === null || age >= 18;
  const highBp = needsLook(st.bp) || (f.sbp ?? 0) >= 130 || (f.dbp ?? 0) >= 85;

  if (highBp && adult) add("bp-week", `${cap(your)} blood pressure needs a closer look. 7 days of home readings give the true number.`);
  if (me && f.smoker) add("quit-coach", "Stopping smoking is the biggest thing you can do for your heart. Get help with every craving.");
  if (me && needsLook(st.mood)) add("mood-steps", "Your mood check suggested things have been heavy. Small planned steps lift mood over 4 weeks.");
  if (me && (needsLook(st.anxiety) || needsLook(st.wellbeing))) add("calm-meter", "Feeling stressed? Watch your pulse come down with 3 minutes of slow breathing.");
  if (me && needsLook(st.sleep)) add("sleep-reset", "Your sleep needs some help. This 6-week plan is what doctors recommend before pills.");
  if (!me && highBp && ["mother", "father", "grandparent"].includes(p.relation)) add("family-watch", `See ${first}'s readings from anywhere, and get told if one is high.`);
  if (adult && age !== null && age >= 30 && age <= 79 && (needsLook(st.heart) || f.sbp || f.smoker || f.weight)) add("heart-rewind", `See how many years ${me ? "you" : first} could take off ${me ? "your" : "their"} heart age.`);
  if (adult && (needsLook(st.diabetes) || needsLook(st.body) || f.diabetes)) add("naija-plate", `${me ? "Your" : `${first}'s`} sugar or weight needs care. Build a better plate with the food ${me ? "you" : "they"} already eat.`);
  if (!f.genotype && (p.relation === "child" || p.relation === "spouse" || (me && age !== null && age >= 16 && age <= 45))) add("genotype", me ? "Know your genotype and what it means for your children." : `Add ${first}'s genotype and see what it means for children.`);
  if (!me && !highBp && adult && age !== null && age >= 40) add("bp-week", `From 40, a yearly blood pressure check matters. Find ${first}'s true number in 7 days.`);
  if (!me && ["mother", "father", "grandparent"].includes(p.relation) && adult) add("family-watch", `Keep an eye on ${first}'s blood pressure with the rest of the family.`);
  if (me) {
    add("calm-meter", "A 3-minute reset for any stressful moment. You'll see your pulse slow down.");
    add("morning", "3 taps each morning, then one small thing to do today.");
  }
  if (adult) add("lab-explainer", `Got lab results? See ${your} numbers explained in plain English.`);
  return out.slice(0, limit);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
