import { NextResponse } from "next/server";
import { clientIp, tooMany } from "@/lib/auth-flow";
import { iqPuzzles } from "@/lib/brain/server";

export const runtime = "nodejs";

/** The puzzles for one IQ Test play, without their answers (those stay on the server). */
export async function POST(req: Request) {
  if (tooMany(`brain-iq:${clientIp(req)}`, 30, 15 * 60_000)) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { token?: unknown } | null;
  try {
    return NextResponse.json(iqPuzzles(b?.token));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
