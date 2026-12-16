import { NextResponse } from "next/server";
import { allow } from "@/lib/pove-call/limit";
import { callOf } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";
import { transcribe } from "@/lib/pove-call/voice";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Turns what the patient said (a short recording) into text, using ElevenLabs speech-to-text. */
export async function POST(req: Request) {
  const u = await currentCaller().catch(() => null);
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
  const text = await transcribe(audio);
  if (text === null) return NextResponse.json({ error: "I couldn't hear that. You can type instead." }, { status: 502 });
  return NextResponse.json({ text });
}
