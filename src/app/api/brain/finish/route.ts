import { NextResponse } from "next/server";
import { clientIp, tooMany } from "@/lib/auth-flow";
import { bundleOffer, finishPlay, gameSettings, isUnlocked } from "@/lib/brain/server";
import { guestOrUser } from "@/lib/pove-call/guest";
import { supabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Finish a brain game: the answers are checked and scored on the server, then saved for the person
 * (someone not logged in gets a private guest session, moved to their account when they sign up).
 * The score is always shown; the full result only once unlocked (or when the game's price is ₦0).
 */
export async function POST(req: Request) {
  if (tooMany(`brain-finish:${clientIp(req)}`, 40, 15 * 60_000)) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { token?: unknown; answers?: unknown } | null;
  const user = supabaseConfigured() ? await guestOrUser().catch(() => null) : null;
  try {
    const { result, full } = await finishPlay(b?.token, b?.answers, user?.id ?? null);
    const open = await isUnlocked(user?.id ?? null, result.game).catch(() => false);
    const [{ price }, bundle] = await Promise.all([gameSettings(result.game).catch(() => ({ price: 0 })), open ? null : bundleOffer()]);
    return NextResponse.json({ result: { ...result, full: open ? full : null }, price, bundle, saved: Boolean(result.id), guest: !user || Boolean(user.is_anonymous) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
