import { json } from "@/lib/http";
import { loadPeople, toolUser } from "@/lib/tools/people-server";

/** Who tools can be used for: "me" and everyone in My family, with what we already know about them. */
export async function GET() {
  const user = await toolUser();
  if (!user) return json({ signedIn: false, people: [] });
  const people = await loadPeople(user.id).catch((e) => { console.error("[tools/people]", e); return null; });
  if (!people) return json({ signedIn: true, people: [] });
  return json({ signedIn: true, people });
}
