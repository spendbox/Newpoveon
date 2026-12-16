export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { myBioAges } from "@/lib/bioage/server";
import { labForSummary } from "@/lib/video/lab";
import { lagosDay } from "@/lib/plan/engine";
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
      <ResultsPanel history={history} lab={lab} />
    </>
  );
}
