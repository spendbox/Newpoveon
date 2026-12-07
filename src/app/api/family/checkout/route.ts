import { handleError, json, readJson } from "@/lib/http";
import { startMemberCheckout } from "@/lib/family/payment";
import { getMember } from "@/lib/family/server";
import { paystackConfigured } from "@/lib/paystack";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

/** Pay for a month for someone in My family. The price comes from Admin, never the browser. */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured() || !paystackConfigured()) return json({ error: "Payments aren't switched on yet." }, 503);
    const user = await currentUser();
    if (!user?.email) return json({ error: "Please log in again." }, 401);
    const { memberId } = await readJson(req, 500);
    const member = typeof memberId === "string" ? await getMember(user.id, memberId) : null;
    if (!member) return json({ error: "Something went wrong." }, 400);
    return json(await startMemberCheckout({ id: user.id, email: user.email }, member));
  } catch (e) {
    return handleError(e);
  }
}
