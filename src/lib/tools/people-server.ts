import "server-only";
import { currentUser, supabaseAdmin, supabaseConfigured, supabaseUser } from "@/lib/supabase/server";
import { getMember, listEntries, listMembers } from "@/lib/family/server";
import type { Answers } from "@/lib/questions";
import { factsFromAnswers, mergeFacts, statusesFrom, type Facts, type Person, type PersonGenotype } from "./people";

/** The signed-in account holder, or null (tools then keep everything on the phone). */
export async function toolUser() {
  if (!supabaseConfigured()) return null;
  return currentUser().catch(() => null);
}

/** Is this person the account holder ("me") or one of their family members? */
export async function ownsPerson(ownerId: string, personId: string): Promise<boolean> {
  if (personId === "me") return true;
  return !!(await getMember(ownerId, personId).catch(() => null));
}

/** Everyone the account holder can use tools for, with what we know about each. */
export async function loadPeople(ownerId: string): Promise<Person[]> {
  const sb = await supabaseUser();
  const [mine, members, saved] = await Promise.all([
    sb.from("screenings").select("created_at, answers, results").order("created_at", { ascending: false }).limit(1).then((r) => r.data?.[0] ?? null, () => null),
    listMembers(ownerId).catch(() => []),
    supabaseAdmin().from("tool_data").select("person_id, data, updated_at").eq("owner_id", ownerId).eq("tool", "_facts").then((r) => r.data ?? [], () => []),
  ]);
  const savedFor = (id: string): Facts | undefined => {
    const row = (saved as { person_id: string; data: Facts; updated_at: string }[]).find((x) => x.person_id === id);
    return row ? { ...row.data, at: row.data.at ?? row.updated_at } : undefined;
  };
  const me: Person = {
    id: "me", name: "Me", relation: "me",
    facts: mergeFacts(factsFromAnswers(mine?.answers as Answers, mine?.created_at), savedFor("me")),
    statuses: statusesFrom(mine?.results),
  };
  const family = await Promise.all(members.map(async (m): Promise<Person> => {
    const last = (await listEntries(ownerId, m.id, "adult", 1).catch(() => []))[0];
    const record: Facts = { dob: m.dob, sex: m.sex, ...(m.genotype && m.genotype !== "unknown" ? { genotype: m.genotype as PersonGenotype } : {}) };
    return {
      id: m.id, name: m.name, relation: m.relation,
      facts: mergeFacts(factsFromAnswers(last?.data as Answers, last?.created_at), savedFor(m.id), record),
      statuses: statusesFrom(last?.result),
    };
  }));
  return [me, ...family];
}
