/**
 * Add a reading with a private "add readings" link, no account needed (e.g. on Mum's phone).
 * POST { token, name, reading }.
 */
import { z } from "zod";
import { cleanText, handleError, json, readJson } from "@/lib/http";
import { addReading, watchForReadingToken } from "@/lib/tools/watch-server";

const Body = z.object({
  token: z.string(),
  name: z.string().trim().min(1).max(40),
  reading: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("bp"), sys: z.number().int().min(60).max(260), dia: z.number().int().min(30).max(160), pulse: z.number().int().min(30).max(220).optional() }),
    z.object({ kind: z.literal("sugar"), sugar: z.number().int().min(20).max(700), sugar_when: z.enum(["fasting", "random"]) }),
  ]),
});

// Best-effort limit per server instance: 30 readings an hour per link.
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Please check the numbers." }, 400);
    const { token, name, reading } = parsed.data;
    const now = Date.now();
    const list = (hits.get(token) ?? []).filter((t) => now - t < 3_600_000);
    if (list.length >= 30) return json({ error: "That's a lot of readings. Please try again later." }, 429);
    hits.set(token, [...list, now]);
    const w = await watchForReadingToken(token);
    if (!w) return json({ error: "This link no longer works. Ask your family for a new one." }, 404);
    return json({ ok: true, status: await addReading(w, reading, cleanText(name, 40)) });
  } catch (e) {
    return handleError(e);
  }
}
