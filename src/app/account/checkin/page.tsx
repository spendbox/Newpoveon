export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { profileFrom } from "@/lib/cards/pick";
import { checkinStatus } from "@/lib/checkins";
import type { Answers } from "@/lib/questions";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getAccount } from "../data";
import { CheckinList } from "../checkin-list";
import { NoChecksYet, PageHead } from "../panels";
import { RenewBox } from "../renew-box";
import { isActive, loadPlan } from "@/lib/plan/server";

export const metadata: Metadata = { title: "Check-ins", robots: { index: false } };

export default async function CheckinsPage() {
  if (!supabaseConfigured()) redirect("/account");
  const { user, history } = await getAccount();
  const active = isActive((await loadPlan(user.id).catch(() => null))?.plan);
  const latest = history[0];
  return (
    <>
      <PageHead eyebrow="My health" title="Check-ins" sub="Short sections to answer again when the time is right. Your scores update and your trends grow, without redoing the whole check." />
      {latest && !active && <div className="mb-6"><RenewBox /></div>}
      {latest ? <CheckinList items={checkinStatus(history, profileFrom(latest.answers as Answers, latest.results))} /> : <NoChecksYet />}
    </>
  );
}
