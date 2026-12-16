import { allow } from "@/lib/pove-call/limit";
import { currentCaller } from "@/lib/supabase/server";
import { forSpeech } from "@/lib/pove-call/util";

export const runtime = "nodejs";
export const maxDuration = 30;

// Will, with exactly the settings used for Pove in the health check (scripts/voice/questions.py).
const VOICE_ID = "bIHbv24MWmeRgasZH58o";

/**
 * Dr. Pove's voice: text in, spoken audio out, streamed so the phone starts playing at the first sound.
 * GET (?text=...) so an audio player can stream it directly. Only for signed-in people, and short texts.
 */
export async function GET(req: Request) {
  const u = await currentCaller().catch(() => null);
  if (!u) return new Response("sign in", { status: 401 });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response("voice off", { status: 503 });
  if (!allow(`speak:${u.id}`, 600, 10 * 60_000)) return new Response("slow down", { status: 429 });
  const q = new URL(req.url).searchParams;
  const text = String(q.get("text") ?? "").trim().slice(0, 700);
  // The sentence before, so each sentence sounds like part of one reply.
  const prev = String(q.get("prev") ?? "").trim().slice(-300);
  if (!text) return new Response("no text", { status: 400 });
  // Try up to three times (a busy moment at the voice service must never mean silence). Each try gets
  // 8 seconds to start sending sound. The last try uses the faster voice model with the same voice.
  for (let i = 0; i < 3; i++) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const model = i < 2 ? "eleven_multilingual_v2" : "eleven_turbo_v2_5";
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=mp3_44100_128&optimize_streaming_latency=2`, {
      method: "POST", signal: ac.signal,
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text: forSpeech(text), ...(prev ? { previous_text: forSpeech(prev) } : {}), model_id: model, voice_settings: { stability: 0.35, similarity_boost: 0.8, style: 0.6, use_speaker_boost: true, speed: 1.0 } }),
    }).catch((e: Error) => { console.error(`[dr-pove speak] try ${i + 1}:`, e.message); return null; });
    clearTimeout(t);
    if (r?.ok && r.body) return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
    if (r) console.error(`[dr-pove speak] try ${i + 1}: ${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`);
    if (r && (r.status === 401 || r.status === 400)) break; // a wrong key or bad text won't get better
    await new Promise((res) => setTimeout(res, 300 * (i + 1)));
  }
  return new Response("voice failed", { status: 502 });
}
