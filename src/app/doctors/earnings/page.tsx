export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { earningsOf } from "@/lib/doctors/card";
import { doctorFor } from "@/lib/doctors/server";
import { currentUser } from "@/lib/supabase/server";
import { naira, Stat } from "../ui";

export const metadata: Metadata = { title: "Earnings", robots: { index: false, follow: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });

export default async function EarningsPage() {
  const user = await currentUser().catch(() => null);
  const d = user ? await doctorFor(user.id) : null;
  if (!d) redirect("/doctors");
  const e = await earningsOf(d.user_id).catch(() => null);
  return (
    <>
      <h1 className="text-[26.5px] leading-tight font-bold">Earnings</h1>
      <p className="mt-1 text-[14px] text-muted">What patients paid for consultations with you. Poveon keeps {d.fee_percent}%; the rest is paid out to you by our team.</p>
      {!d.consult_fee && <p className="mt-3 rounded-[var(--radius-md)] bg-sun-soft px-4 py-3 text-[13.5px] font-semibold text-[#6b4700]">You haven&apos;t set a consultation fee yet. Set it on your Profile page so patients can book and pay.</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Paid by patients" value={naira(e?.gross ?? 0)} sub={`${e?.count ?? 0} consultations`} />
        <Stat label="Poveon's share" value={naira(e?.kept ?? 0)} />
        <Stat label="Your share" value={naira(e?.net ?? 0)} />
        <Stat label="Owed to you" value={naira(e?.owed ?? 0)} tone="good" sub={`${naira(e?.paidOut ?? 0)} already paid out`} />
      </div>
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Recent payments</h2>
        {!e?.recent.length ? <p className="rounded-[var(--radius-lg)] bg-surface p-5 text-[14px] text-muted">No paid consultations yet.</p> : (
          <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
            {e.recent.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3 text-[14px]">
                <span className="min-w-0 flex-1"><b>{naira(r.amount)}</b><span className="block text-[12.5px] text-muted">{when.format(new Date(r.at))}</span></span>
                <span className="text-right"><b className="block">{naira(r.net)}</b><span className={`text-[12px] font-semibold ${r.paidOut ? "text-good-text" : "text-muted"}`}>{r.paidOut ? "Paid out" : "Waiting for payout"}</span></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
