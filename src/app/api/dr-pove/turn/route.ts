import { NextResponse } from "next/server";
import { allow } from "@/lib/pove-call/limit";
import { callOf, takeTurn } from "@/lib/pove-call/server";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** One back-and-forth: the patient said something, Dr Pove answers. */
export async function POST(req: Request) {
  const u = await currentUser().catch(() => null);
  if (!u) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { id?: string; text?: string } | null;
  if (!b?.id) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  if (!allow(`turn:${u.id}`, 40, 10 * 60_000)) return NextResponse.json({ error: "Too fast. Please wait a moment." }, { status: 429 });
  const call = await callOf(u.id, b.id);
  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });
  try { return NextResponse.json(await takeTurn(call, String(b.text ?? ""))); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
