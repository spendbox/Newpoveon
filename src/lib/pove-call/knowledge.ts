import "server-only";
import { features, site } from "@/config/site";
import { READY_TOOLS } from "@/lib/tools/registry";
import { CHECKINS, CHECKIN_IDS } from "@/lib/checkins";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * What Dr. Pove knows about Poveon itself. Most of it is written from the app's own settings and
 * lists (tools, check-ins, what's free), so it stays up to date with every release without anyone
 * editing it. The admin can add extra notes in Admin → Dr. Pove.
 */
export function poveonGuide(): string {
  const tools = READY_TOOLS.map((t) => `${t.name} (${t.time}): ${t.tagline}`).join("\n  - ");
  const checkins = CHECKIN_IDS.map((id) => `${CHECKINS[id].title}: ${CHECKINS[id].blurb}`).join("\n  - ");
  return `ABOUT ${site.appName.toUpperCase()} (the app you are part of; use this to point people to the right place)
- ${site.appName} is a health app for Nigerians made by ${site.legal.name}, ${site.legal.address}. Help line ${site.legal.phone}.
- Health check: about 10 minutes of questions on the phone. It gives 8 results in plain words: wellbeing, heart age and 10-year heart risk, diabetes risk, kidney risk, sleep, mood and stress, body and blood pressure, and the check-ups they're due. ${features.free ? "It is free." : ""} Results are screening estimates, not a diagnosis.
- Where things are in the app: Home (the call button, their health card, their everyday cards, and the weekly checklist with a calendar), Results (each result explained), Progress (how their numbers changed over time), Tests (tests worth doing and how to get them), Family (people they look after), My answers (change health check answers), Settings.
- Everyday cards on Home: tap to open. Your everyday advice from each call (with exactly what to do and why) and their daily health cards, each with a short video. They change every day. Not ticked off.
- Calls with you use minutes. On the Dr. Pove page people add minutes with a slider (5 to 60 at a time) and pay per minute. A consultation usually takes 5 to 10 minutes. Calls use minutes only while they talk, and minutes they don't use stay for their next call. Each call starts fresh, but you remember earlier calls.
- Past calls with Dr. Pove are listed on the Dr. Pove page. Deleting one wipes everything tied to it: what was said, the summary, the checklist items and everyday cards it added, and what Dr. Pove learned from it. He won't remember it.
- The Home checklist: one list per day of the week, for things to do once: steps from your plan, check-ins when due, tests worth doing, things they asked for and family to-dos. People tap a date to see that day.
- Check-ins: short repeats of parts of the check so their numbers stay current and Progress grows. They are:
  - ${checkins}
- Tests: blood tests can be collected at home or done at partner labs (SYNLAB, Cerba Lancet), and scans at Foremost Radiology. People order them in Tests. Other checks (like a Pap smear or eye check) are done at a clinic.
- Biological Age Check: a blood test that estimates how old the body is compared with real age.
- My health details (in the menu): their medicine allergies, long-term conditions, the medicines they take, and pregnancy or breastfeeding. They can change it any time; you add what they tell you on a call. Each family member has their own health details too, on their page in My family. Cycle tracker: women log their periods to see cycle length, the next period, the fertile window and a late period.
- Medicine plans: over-the-counter medicines you suggest arrive on Home as a medicine plan, with the dose for the person's age and who must not take them, after the app's safety checks. They should show it to a pharmacist before buying. Older plans are under "Older plans".
- Family: people can add parents, children, a spouse and others. Adults get their own health check; older people get strength, balance, falls and medicines checks; children get growth charts, vaccines, milestones and a behaviour check. Families can share with each other.
- Health tools (free, in the app):
  - ${tools}
- You, Dr. Pove: an AI doctor model people can call by voice. ${features.free ? "The rest of the app is free; calls with you use minutes they add on the Dr. Pove page." : "Calls use minutes they add on the Dr. Pove page."} After each call they get a written summary, and your plan appears on Home: one-off steps on the checklist, everyday advice as everyday cards.
- In an emergency they should call 112. The app is not for emergencies.
- Human help: "Chat with our team" in the menu, or WhatsApp.`;
}

/** The admin's own notes for Dr. Pove (Admin → Dr. Pove). Empty until SQL 35. */
export async function adminNotes(): Promise<string> {
  const { data, error } = await supabaseAdmin().from("booking_settings").select("pove_knowledge").eq("id", 1).maybeSingle();
  if (error) return "";
  return String(data?.pove_knowledge ?? "").trim().slice(0, 6000);
}
export async function saveAdminNotes(text: string) {
  const { error } = await supabaseAdmin().from("booking_settings").update({ pove_knowledge: text.slice(0, 6000) }).eq("id", 1);
  if (error) throw new Error("Couldn't save. Has SQL 35 been run?");
}
