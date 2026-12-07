import { handleError, isEmail, json, readJson } from "@/lib/http";
import { cleanDraft, startDraftCheckout } from "@/lib/family/payment";
import { paystackConfigured } from "@/lib/paystack";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Save a check started for a family member on the public page. The answers are checked here, kept
 * with the payment, and saved to the account (made if needed) once Paystack confirms.
 */
export async function POST(req: Request) {
  try {
    if (!supabaseConfigured() || !paystackConfigured()) return json({ error: "Saving isn't switched on yet." }, 503);
    const body = await readJson(req, 40_000);
    if (body.consent !== true) return json({ error: "Please tick the box to confirm." }, 400);
    const draft = cleanDraft(body.draft);
    if (!draft) return json({ error: "Some answers are missing. Please go back and check." }, 400);
    const user = await currentUser().catch(() => null);
    const email = user?.email ?? (isEmail(body.email) ? body.email.trim().toLowerCase() : null);
    if (!email) return json({ error: "Please enter a valid email address." }, 400);
    return json(await startDraftCheckout(email, user?.id ?? null, draft));
  } catch (e) {
    return handleError(e);
  }
}
