import { NextResponse } from "next/server";
import { features } from "@/config/site";
import { lagosDay } from "@/lib/plan/engine";
import { currentUser, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Can this person use Plus tools? Plus = an active plan. When the tools paywall is off, everyone can.
 * Answers { open, signedIn, member }: `open` is what the tools act on.
 */
export async function GET() {
  const paywall = features.toolsPaywall;
  if (!supabaseConfigured()) return NextResponse.json({ open: !paywall, signedIn: false, member: false });
  const user = await currentUser().catch(() => null);
  if (!user) return NextResponse.json({ open: !paywall, signedIn: false, member: false });
  const { data: plan } = await supabaseAdmin().from("plans").select("status, paid_until").eq("user_id", user.id).maybeSingle();
  const member = Boolean(plan && plan.status === "active" && plan.paid_until && plan.paid_until >= lagosDay());
  return NextResponse.json({ open: !paywall || member, signedIn: true, member }, { headers: { "Cache-Control": "private, no-store" } });
}
