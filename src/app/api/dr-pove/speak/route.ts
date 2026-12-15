import { allow } from "@/lib/pove-call/limit";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const VOICE_ID = "bIHbv24MWmeRgasZH58o"; // Will: the same friendly voice as Pove in the health check

/** Dr Pove's voice: text in, spoken audio out. Only for signed-in people, and short texts. */
export async function POST(req: Request) {
  const u = await currentUser().catch(() => null);
  if (!u) return new Response("sign in", { status: 401 });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response("voice off", { status: 503 });
  if (!allow(`speak:${u.id}`, 80, 10 * 60_000)) return new Response("slow down", { status: 429 });
  const b = (await req.json().catch(() => null)) as { text?: string } | null;
  const text = String(b?.text ?? "").trim().slice(0, 700);
  if (!text) return new Response("no text", { status: 400 });
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 0.98 } }),
  }).catch(() => null);
  if (!r?.ok || !r.body) return new Response("voice failed", { status: 502 });
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
