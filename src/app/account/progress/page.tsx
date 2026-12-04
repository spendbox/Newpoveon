export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { ProgressPanel, PageHead } from "../panels";

export const metadata: Metadata = { title: "My progress", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/account/progress">) {
  const sp = await searchParams;
  if (!supabaseConfigured()) redirect("/account");
  const { history } = await getAccount();
  return (
    <>
      <PageHead eyebrow="My health" title="My progress" sub="How your scores change with each check and check-in." />
      <ProgressPanel history={history} saved={typeof sp.saved === "string" ? sp.saved : null} />
    </>
  );
}
