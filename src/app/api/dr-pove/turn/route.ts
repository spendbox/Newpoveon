import { NextResponse } from "next/server";
import { allow } from "@/lib/pove-call/limit";
import { callOf, prepareTurn, streamTurn } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";
import { transcribe } from "@/lib/pove-call/voice";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * One back-and-forth: the patient said something, Dr. Pove answers, streamed line by line (JSON lines).
 * Send typed words as JSON { id, text }, or a recording as a form { id, audio }: then it's turned into
 * text here first (one trip instead of two), and the first line says what was heard.
 */
export async function POST(req: Request) {
  const u = await currentCaller().catch(() => null);
  if (!u) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let b: { id?: string; text?: string } | null = null;
  let audio: Blob | null = null;
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const a = form?.get("audio");
    if (a instanceof Blob) audio = a;
    b = { id: String(form?.get("id") ?? "") };
  } else b = (await req.json().catch(() => null)) as { id?: string; text?: string } | null;
  if (!b?.id) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  if (audio && (audio.size < 800 || audio.size > 6_000_000)) return NextResponse.json({ error: "I didn't catch that. Please try again." }, { status: 400 });
  if (!allow(`turn:${u.id}`, 40, 10 * 60_000)) return NextResponse.json({ error: "Too fast. Please wait a moment." }, { status: 429 });
  const call = await callOf(u.id, b.id);
  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });
  let heard: string | undefined;
  if (audio) {
    const t = await transcribe(audio);
    if (t === null) return NextResponse.json({ error: "I couldn't hear that. You can type instead." }, { status: 502 });
    if (!t) return NextResponse.json({ error: "I didn't catch that. Please try again.", heard: "" }, { status: 400 });
    heard = t;
  }
  let prep;
  try { prep = prepareTurn(call, heard ?? String(b.text ?? "")); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctrl) {
      // If the phone drops the line mid-answer, keep going anyway: the turn is only saved at the end.
      let open = true;
      const put = (x: unknown) => { if (!open) return; try { ctrl.enqueue(enc.encode(JSON.stringify(x) + "\n")); } catch { open = false; } };
      if (heard) put({ heard: prep.text });
      try { for await (const ev of streamTurn(prep)) put(ev); }
      catch (e) { console.error("[dr-pove turn stream]", (e as Error).message); }
      try { ctrl.close(); } catch { /* the phone already hung up */ }
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
