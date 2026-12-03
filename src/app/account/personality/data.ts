import "server-only";
import { supabaseUser } from "@/lib/supabase/server";
import { personalityFor, type PersonalityId } from "@/lib/personality";
import type { Answers } from "@/lib/questions";

/**
 * The signed-in person's health personality, from their most recent answers: their latest check
 * first, else the answers saved on their profile. Works for anyone who took the check before this
 * feature existed. Null only if they've never answered.
 */
export async function myPersonality(history: { answers?: unknown }[]): Promise<PersonalityId | null> {
  const fromCheck = history.find((h) => h.answers && typeof h.answers === "object")?.answers as Answers | undefined;
  if (fromCheck) return personalityFor(fromCheck);
  try {
    const sb = await supabaseUser();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data } = await sb.from("profiles").select("latest_answers").eq("id", user.id).maybeSingle();
    const a = data?.latest_answers as Answers | null | undefined;
    return a && typeof a === "object" && Object.keys(a).length ? personalityFor(a) : null;
  } catch {
    return null;
  }
}
