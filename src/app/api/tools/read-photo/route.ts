/**
 * Reads a photo (BP monitor, plate of food or lab sheet) with Claude and returns structured numbers.
 * The photo is not stored. If ANTHROPIC_API_KEY isn't set, answers 503 and the screens fall back to
 * typing the numbers in.
 *
 * Refusals: uses the server-side fallback (betas server-side-fallback-2026-07-01, fallbacks "default"),
 * and still checks stop_reason, answering "unreadable" when the reply was declined.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { READERS } from "@/lib/tools/read-photo";
import { features } from "@/config/site";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  kind: z.enum(["bp", "plate", "lab"]),
  image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,/).max(7_000_000),
});

// Best-effort limit per server instance: 20 photos an hour per address.
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (list.length >= 20) return false;
  list.push(now);
  hits.set(ip, list);
  return true;
}

export async function POST(req: Request) {
  if (!features.photoReading || !process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ error: "too_many" }, { status: 429 });

  const { kind, image } = parsed.data;
  const [, mediaType, data] = image.match(/^data:(image\/(?:jpeg|png|webp));base64,([\s\S]*)$/)!;
  const reader = READERS[kind];
  const client = new Anthropic();
  try {
    const msg = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low", format: betaZodOutputFormat(reader.schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType as "image/jpeg" | "image/png" | "image/webp", data } },
          { type: "text", text: reader.prompt },
        ],
      }],
    });
    if (msg.stop_reason === "refusal" || !msg.parsed_output) return NextResponse.json({ error: "unreadable" }, { status: 422 });
    return NextResponse.json({ result: msg.parsed_output });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "busy" }, { status: 429 });
    console.error("read-photo failed", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
