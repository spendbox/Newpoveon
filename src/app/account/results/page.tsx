export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { myBioAges } from "@/lib/bioage/server";
import { labForSummary } from "@/lib/video/lab";
import { lagosDay } from "@/lib/plan/engine";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Pove } from "@/app/check/pove";
import { ResultsPanel, PageHead } from "../panels";

export const metadata: Metadata = { title: "My results", robots: { index: false } };

export default async function Page() {
  if (!supabaseConfigured()) redirect("/account");
  const [{ history }, bio] = await Promise.all([getAccount(), myBioAges().catch(() => [])]);
  // The latest blood test joins the summary video if it's from the last 12 months.
  const lab = labForSummary(bio[0], lagosDay());
  return (
    <>
      <PageHead eyebrow="My health" title="My results" sub="Your latest result for each part of your health, and how to improve it." />
      {history.length > 0 && (
        <Link href="/account/dr-pove" className="mb-5 flex items-center gap-4 rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#eef3f9,#e3f1eb)] p-4 transition hover:shadow-[var(--shadow-md)]">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface shadow-sm"><Pove size={44} doctor /></span>
          <span className="min-w-0 flex-1"><b className="block text-[16px]">Talk to Dr Pove about your results</b><span className="block text-sm text-muted">He knows your health check and links it to how you feel.</span></span>
          <Icon name="arrowRight" size={20} strokeWidth={2} className="shrink-0 text-brand" />
        </Link>
      )}
      <ResultsPanel history={history} lab={lab} />
    </>
  );
}
