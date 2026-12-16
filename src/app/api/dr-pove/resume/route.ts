import { NextResponse } from "next/server";
import { callOf, resumeCall } from "@/lib/pove-call/server";
import { currentCaller } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Back after leaving the browser: the time away isn't counted. Answers with the seconds left. */
export async function POST(req: Request) {
  const u = await currentCaller().catch(() => null);
  if (!u) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { id?: string; away?: number } | null;
  const call = b?.id ? await callOf(u.id, b.id) : null;
  if (!call) return NextResponse.json({ error: "Call not found." }, { status: 404 });
  if (call.status === "ended") return NextResponse.json({ ended: true });
  const left = await resumeCall(call, Number(b?.away) || 0);
  return NextResponse.json({ secondsLeft: left });
}
