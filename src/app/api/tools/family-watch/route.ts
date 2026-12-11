/**
 * Family Watch, for signed-in people.
 * GET: my watches (members and readings). POST { action }: create, reading, invite, readingLink,
 * join, alerts, leave, delete.
 */
import { z } from "zod";
import { cleanText, handleError, json, readJson } from "@/lib/http";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { addReading, createWatch, isMember, joinWatch, myWatches, newLink, plusOpen, watchForInvite } from "@/lib/tools/watch-server";

const Reading = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("bp"), sys: z.number().int().min(60).max(260), dia: z.number().int().min(30).max(160), pulse: z.number().int().min(30).max(220).optional() }),
  z.object({ kind: z.literal("sugar"), sugar: z.number().int().min(20).max(700), sugar_when: z.enum(["fasting", "random"]) }),
]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), name: z.string().trim().min(1).max(40), relation: z.enum(["mother", "father", "grandparent", "spouse", "sibling", "child", "other"]), tracks: z.array(z.enum(["bp", "sugar"])).min(1), me: z.string().trim().min(1).max(40) }),
  z.object({ action: z.literal("reading"), watchId: z.string(), reading: Reading }),
  z.object({ action: z.enum(["invite", "readingLink", "leave", "delete"]), watchId: z.string() }),
  z.object({ action: z.literal("alerts"), watchId: z.string(), on: z.boolean() }),
  z.object({ action: z.literal("join"), token: z.string(), me: z.string().trim().min(1).max(40) }),
]);

export async function GET() {
  try {
    if (!supabaseConfigured()) return json({ signedIn: false, plus: false, watches: [] });
    const user = await currentUser();
    if (!user) return json({ signedIn: false, plus: false, watches: [] });
    return json({ signedIn: true, plus: await plusOpen(user.id), watches: await myWatches(user.id) });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await currentUser();
    if (!user) return json({ error: "Please sign in first." }, 401);
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Please check the details." }, 400);
    const b = parsed.data;
    const db = supabaseAdmin();

    if (b.action === "join") {
      const w = await watchForInvite(b.token);
      if (!w) return json({ error: "This invite link has expired. Ask for a new one." }, 404);
      await joinWatch(w.id, user.id, cleanText(b.me, 40));
      return json({ ok: true, watchId: w.id });
    }
    if (b.action === "create") {
      if (!(await plusOpen(user.id))) return json({ error: "Family Watch comes with Poveon Plus." }, 402);
      const { count } = await db.from("family_watches").select("id", { count: "exact", head: true }).eq("owner_id", user.id);
      if ((count ?? 0) >= 6) return json({ error: "You can watch up to 6 people." }, 400);
      return json({ ok: true, watchId: await createWatch(user.id, cleanText(b.me, 40), cleanText(b.name, 40), b.relation, b.tracks) });
    }

    const role = await isMember(user.id, b.watchId);
    if (!role) return json({ error: "Not found." }, 404);

    switch (b.action) {
      case "reading": {
        const { data: w } = await db.from("family_watches").select("id, name").eq("id", b.watchId).single();
        const { data: m } = await db.from("family_watch_members").select("name").eq("watch_id", b.watchId).eq("user_id", user.id).single();
        return json({ ok: true, status: await addReading(w!, b.reading, m?.name ?? "Family") });
      }
      case "invite":
      case "readingLink":
        if (role !== "owner") return json({ error: "Only the person who set this up can do that." }, 403);
        return json({ ok: true, url: await newLink(b.watchId, b.action === "invite" ? "invite" : "reading") });
      case "alerts":
        await db.from("family_watch_members").update({ alerts: b.on }).eq("watch_id", b.watchId).eq("user_id", user.id);
        return json({ ok: true });
      case "leave":
        if (role === "owner") return json({ error: "You set this up. Delete it instead." }, 400);
        await db.from("family_watch_members").delete().eq("watch_id", b.watchId).eq("user_id", user.id);
        return json({ ok: true });
      case "delete":
        if (role !== "owner") return json({ error: "Only the person who set this up can delete it." }, 403);
        await db.from("family_watches").delete().eq("id", b.watchId).eq("owner_id", user.id);
        return json({ ok: true });
    }
  } catch (e) {
    return handleError(e);
  }
}
