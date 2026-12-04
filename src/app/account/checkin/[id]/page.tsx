export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CHECKINS, isCheckinId } from "@/lib/checkins";
import type { Answers } from "@/lib/questions";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../data";
import { NoChecksYet, PageHead } from "../../panels";
import { CheckinForm } from "./checkin-form";

export const metadata: Metadata = { title: "Check-in", robots: { index: false } };

export default async function CheckinPage({ params }: PageProps<"/account/checkin/[id]">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  if (!isCheckinId(id)) notFound();
  const { history } = await getAccount();
  const latest = history[0];
  const c = CHECKINS[id];
  return (
    <div className="max-w-2xl">
      <PageHead eyebrow={`Check-in · about ${c.minutes} minute${c.minutes > 1 ? "s" : ""}`} title={c.title} sub={c.blurb} />
      {latest ? <CheckinForm id={id} base={latest.answers as Answers} /> : <NoChecksYet />}
    </div>
  );
}
