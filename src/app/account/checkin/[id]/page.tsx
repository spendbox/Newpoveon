export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CHECKINS, isCheckinId } from "@/lib/checkins";
import type { Answers } from "@/lib/questions";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../../data";
import { NoChecksYet, PageHead } from "../../panels";
import { CheckinForm } from "./checkin-form";
import { RenewBox } from "../../renew-box";
import { isActive, loadPlan } from "@/lib/plan/server";

export const metadata: Metadata = { title: "Check-in", robots: { index: false } };

export default async function CheckinPage({ params }: PageProps<"/account/checkin/[id]">) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  if (!isCheckinId(id)) notFound();
  const { user, history } = await getAccount();
  const active = isActive((await loadPlan(user.id).catch(() => null))?.plan);
  const latest = history[0];
  const c = CHECKINS[id];
  return (
    <div className="max-w-2xl">
      <PageHead eyebrow={`Check-in · about ${c.minutes} minute${c.minutes > 1 ? "s" : ""}`} title={c.title} sub={c.blurb} />
      {!latest ? <NoChecksYet /> : active ? <CheckinForm id={id} base={latest.answers as Answers} /> : <div className="mt-6"><RenewBox /></div>}
    </div>
  );
}
