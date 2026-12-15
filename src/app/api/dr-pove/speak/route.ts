import { allow } from "@/lib/pove-call/limit";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

// Will, with exactly the settings used for Pove in the health check (scripts/voice/questions.py).
const VOICE_ID = "bIHbv24MWmeRgasZH58o";

/**
 * Dr Pove's voice: text in, spoken audio out, streamed so the phone starts playing at the first sound.
 * GET (?text=...) so an audio player can stream it directly. Only for signed-in people, and short texts.
 */
export async function GET(req: Request) {
  const u = await currentUser().catch(() => null);
  if (!u) return new Response("sign in", { status: 401 });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response("voice off", { status: 503 });
  if (!allow(`speak:${u.id}`, 80, 10 * 60_000)) return new Response("slow down", { status: 429 });
  const text = String(new URL(req.url).searchParams.get("text") ?? "").trim().slice(0, 700);
  if (!text) return new Response("no text", { status: 400 });
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text: text.replace(/Poveon/g, "Pov-eon"), model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.35, similarity_boost: 0.8, style: 0.6, use_speaker_boost: true, speed: 1.0 } }),
  }).catch(() => null);
  if (!r?.ok || !r.body) return new Response("voice failed", { status: 502 });
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
