import { handleError, json, readJson } from "@/lib/http";
import { cleanEntries, startMemberCheckout } from "@/lib/family/payment";
import { getMember } from "@/lib/family/server";
import { paystackConfigured } from "@/lib/paystack";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

/** Pay for a month for someone in My family. The price comes from Admin, never the browser. */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured() || !paystackConfigured()) return json({ error: "Payments aren't switched on yet." }, 503);
    const user = await currentUser();
    if (!user?.email) return json({ error: "Please log in again." }, 401);
    const body = await readJson(req, 60_000);
    const member = typeof body.memberId === "string" ? await getMember(user.id, body.memberId) : null;
    if (!member) return json({ error: "Something went wrong." }, 400);
    // Answers filled in before paying travel with the payment, and are saved once it's confirmed.
    const entries = body.entries ? cleanEntries({ entries: body.entries }, member) : [];
    if (!entries) return json({ error: "Some answers are missing. Please check and try again." }, 400);
    return json(await startMemberCheckout({ id: user.id, email: user.email }, member, entries));
  } catch (e) {
    return handleError(e);
  }
}
