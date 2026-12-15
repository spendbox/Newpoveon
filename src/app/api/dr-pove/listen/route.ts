import { NextResponse } from "next/server";
import { allow } from "@/lib/pove-call/limit";
import { callOf } from "@/lib/pove-call/server";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Turns what the patient said (a short recording) into text, using ElevenLabs speech-to-text. */
export async function POST(req: Request) {
  const u = await currentUser().catch(() => null);
  if (!u) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return NextResponse.json({ error: "voice_off" }, { status: 503 });
  if (!allow(`listen:${u.id}`, 40, 10 * 60_000)) return NextResponse.json({ error: "Too fast. Please wait a moment." }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const id = String(form?.get("id") ?? "");
  if (!(audio instanceof Blob) || audio.size < 800 || audio.size > 6_000_000) return NextResponse.json({ error: "I didn't catch that. Please try again." }, { status: 400 });
  const call = await callOf(u.id, id);
  if (!call || (call.status !== "paid" && call.status !== "active")) return NextResponse.json({ error: "This call has ended." }, { status: 400 });
  const out = new FormData();
  out.append("model_id", "scribe_v1");
  out.append("tag_audio_events", "false");
  out.append("file", audio, "speech.webm");
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: out }).catch(() => null);
  if (!r?.ok) {
    console.error("[dr-pove listen]", r?.status);
    return NextResponse.json({ error: "I couldn't hear that. You can type instead." }, { status: 502 });
  }
  const d = (await r.json().catch(() => ({}))) as { text?: string };
  return NextResponse.json({ text: String(d.text ?? "").trim() });
}
