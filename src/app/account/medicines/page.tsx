export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { supabaseConfigured } from "@/lib/supabase/server";
import { listPlans } from "@/lib/meds/server";
import { getUser } from "../data";
import { PageHead } from "../panels";
import { MedPlansCard } from "../med-plans-card";

export const metadata: Metadata = { title: "Medicines", robots: { index: false } };

/** Every medicine plan Dr. Pove has sent, newest first, and a way to keep health details up to date. */
export default async function MedicinesPage() {
  if (!supabaseConfigured()) redirect("/account");
  const user = await getUser();
  const plans = await listPlans(user.id);
  return (
    <>
      <PageHead eyebrow="My health" title="Medicines" />
      <p className="-mt-2 mb-5 max-w-2xl text-[15.5px] text-muted">Over-the-counter medicines Dr. Pove suggested on your calls, with the dose for each person&apos;s age. Always check with a pharmacist before you buy.</p>
      <div className="flex max-w-2xl flex-col gap-4">
        {/* eslint-disable-next-line react-hooks/purity -- a server page, worked out once per request */}
        {plans.length ? <MedPlansCard plans={plans} now={Date.now()} /> : (
          <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-6 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name="pill" size={26} strokeWidth={2} /></span>
            <h2 className="mt-3 text-[18px] font-bold">No medicine plans yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-[15px] text-muted">When Dr. Pove suggests a medicine on a call, it appears here and on Home, after safety checks.</p>
            <Link href="/account/dr-pove" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Talk to Dr. Pove</Link>
          </div>
        )}
        <Link href="/account/health" className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-surface px-4 py-4 hover:bg-surface-2">
          <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-act-bg text-act-text"><Icon name="shield" size={20} strokeWidth={2} /></span><span><span className="block text-[15.5px] font-semibold">My health details</span><span className="block text-[14px] text-muted">Allergies, conditions, medicines you take, pregnancy</span></span></span>
          <Icon name="arrowRight" size={18} strokeWidth={2.2} className="shrink-0 text-muted" />
        </Link>
      </div>
    </>
  );
}
