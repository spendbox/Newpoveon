export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { myBioAges } from "@/lib/bioage/server";
import { kidneyForResult } from "@/lib/bioage/phenoage";
import type { LabInput } from "@/lib/video/summary";
import { lagosDay } from "@/lib/plan/engine";
import { ResultsPanel, PageHead } from "../panels";

export const metadata: Metadata = { title: "My results", robots: { index: false } };

export default async function Page() {
  if (!supabaseConfigured()) redirect("/account");
  const [{ history }, bio] = await Promise.all([getAccount(), myBioAges().catch(() => [])]);
  // The latest blood test joins the summary video if it's from the last 12 months.
  const b = bio[0];
  const today = lagosDay();
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  const lab: LabInput | null = b && b.sample_date >= yearAgo
    ? { phenoAge: b.pheno_age, realAge: b.age_years, kidney: (() => { const k = kidneyForResult(b); return k ? { status: k.status } : null; })() }
    : null;
  return (
    <>
      <PageHead eyebrow="My health" title="My results" sub="Your latest result for each part of your health, and how to improve it." />
      <ResultsPanel history={history} lab={lab} />
    </>
  );
}
