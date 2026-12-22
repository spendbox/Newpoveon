import { NextResponse } from "next/server";
import { clientIp, tooMany } from "@/lib/auth-flow";
import { isGameSlug } from "@/lib/brain/games";
import { startPlay } from "@/lib/brain/server";

export const runtime = "nodejs";

/** Start a brain game: a fresh, signed random seed (no account needed). */
export async function POST(req: Request) {
  if (tooMany(`brain-start:${clientIp(req)}`, 60, 15 * 60_000)) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { game?: unknown } | null;
  if (!isGameSlug(b?.game)) return NextResponse.json({ error: "Unknown game." }, { status: 400 });
  try {
    return NextResponse.json(await startPlay(b.game));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
