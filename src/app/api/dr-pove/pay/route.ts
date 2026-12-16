import { NextResponse } from "next/server";
import { clientIp, tooMany } from "@/lib/auth-flow";
import { isEmail } from "@/lib/http";
import { guestOrUser } from "@/lib/pove-call/guest";
import { startTopup } from "@/lib/pove-call/server";
import { supabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * "Pay and talk to Dr. Pove" from the home page: no account needed. Someone not logged in becomes a
 * guest (their email is only for the Paystack receipt), then goes to Paystack. Returns the page to open.
 */
export async function POST(req: Request) {
  if (!supabaseConfigured()) return NextResponse.json({ error: "Dr. Pove isn't switched on yet." }, { status: 503 });
  if (tooMany(`pove-pay:${clientIp(req)}`, 12, 15 * 60_000)) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { minutes?: unknown; email?: unknown } | null;
  const user = await guestOrUser();
  // Guests switched off in Supabase: log in first, then buy minutes as before.
  if (!user) return NextResponse.json({ url: "/login?next=/account/dr-pove" });
  const guest = Boolean(user.is_anonymous);
  const email = guest ? (isEmail(b?.email) ? String(b?.email).trim().toLowerCase() : "") : user.email ?? "";
  if (guest && !email) return NextResponse.json({ error: "Please enter your email for the receipt." }, { status: 400 });
  try {
    const url = await startTopup({ id: user.id, email }, Number(b?.minutes), guest ? "/talk" : "/account/dr-pove");
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
