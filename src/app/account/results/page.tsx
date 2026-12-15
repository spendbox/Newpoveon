export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { myBioAges } from "@/lib/bioage/server";
import { labForSummary } from "@/lib/video/lab";
import { lagosDay } from "@/lib/plan/engine";
import { ResultsChat } from "./results-chat";
import type { Results } from "@/lib/scoring/results";
import { ResultsPanel, PageHead } from "../panels";

export const metadata: Metadata = { title: "My results", robots: { index: false } };

/** Questions to start with, from their own results. */
function starters(r: Results): string[] {
  const flagged = r.cards.filter((c) => c.status !== "good").sort((a, b) => Number(b.status === "act") - Number(a.status === "act"));
  return [
    "What should I focus on first?",
    ...flagged.slice(0, 2).map((c) => `Why is my ${c.topic.toLowerCase()} result like this?`),
    r.heart ? "What does my heart age mean?" : "What do my results mean?",
  ].slice(0, 4);
}

export default async function Page() {
  if (!supabaseConfigured()) redirect("/account");
  const [{ user, history }, bio] = await Promise.all([getAccount(), myBioAges().catch(() => [])]);
  // The latest blood test joins the summary video if it's from the last 12 months.
  const lab = labForSummary(bio[0], lagosDay());
  return (
    <>
      <PageHead eyebrow="My health" title="My results" sub="Your latest result for each part of your health, and how to improve it." />
      {history.length > 0 && <ResultsChat userKey={user.id} starters={starters(history[0].results)} />}
      <ResultsPanel history={history} lab={lab} />
    </>
  );
}
