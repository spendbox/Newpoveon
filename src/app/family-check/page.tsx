export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/page-hero";
import { loadPlanSettings } from "@/lib/plan/settings";
import { lagosDay } from "@/lib/plan/engine";
import { currentUser } from "@/lib/supabase/server";
import { FamilyStart } from "./family-start";

export const metadata: Metadata = {
  title: "Check on someone you love",
  description: "A health check for Mom or Dad, growth and vaccines for your children. Start now, no account needed.",
};

/** Start a check for a family member without an account. Paying saves it and makes the account. */
export default async function FamilyCheckPage() {
  const [s, user] = await Promise.all([loadPlanSettings().catch(() => null), currentUser().catch(() => null)]);
  return (
    <>
      <div className="bg-[#0E2A24]"><SiteHeader back /></div>
      <main className="mx-auto w-full max-w-2xl min-w-0 px-5 pt-4 pb-24">
        <FamilyStart price={s?.familyPrice ?? 750} signedInEmail={user?.email ?? null} today={lagosDay()} />
      </main>
    </>
  );
}
