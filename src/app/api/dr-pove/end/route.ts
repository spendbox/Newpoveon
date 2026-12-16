import { NextResponse } from "next/server";
import { callOf, endCall } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  const u = await currentCaller().catch(() => null);
  if (!u) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { id?: string } | null;
  const call = b?.id ? await callOf(u.id, b.id) : null;
  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });
  if (call.status === "pending") return NextResponse.json({ error: "This call hasn't been paid for." }, { status: 400 });
  await endCall(call);
  return NextResponse.json({ ok: true });
}
