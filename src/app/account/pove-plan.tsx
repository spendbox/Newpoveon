"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import type { PlanRow, PlanView } from "@/lib/pove-call/util";
import { tickPlanAction } from "./dr-pove/actions";

/**
 * The plan from the last call with Dr Pove, as a checklist: what to do today (daily items tick
 * again each day) and this week. Ticks are saved to the account, so they show on any device.
 */
export function PovePlan({ callId, headline, view, urgent, summaryLink = true }: { callId: string; headline: string; view: PlanView; urgent: boolean; summaryLink?: boolean }) {
  const [done, setDone] = useState<Set<string>>(() => new Set([...view.today, ...view.week].filter((r) => r.done).map((r) => r.key)));
  const [, start] = useTransition();
  const total = view.total;
  const count = done.size;

  function toggle(r: PlanRow) {
    const on = !done.has(r.key);
    const next = new Set(done);
    if (on) next.add(r.key); else next.delete(r.key);
    setDone(next);
    start(async () => {
      const ok = await tickPlanAction(callId, r.key, on).catch(() => false);
      if (!ok) setDone((d) => { const back = new Set(d); if (on) back.delete(r.key); else back.add(r.key); return back; });
    });
  }

  const row = (r: PlanRow) => {
    const on = done.has(r.key);
    return (
      <li key={r.key}>
        <button type="button" onClick={() => toggle(r)} aria-pressed={on}
          className={`flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition-colors ${on ? "bg-white/5" : "bg-white/10 hover:bg-white/15"}`}>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${on ? "border-[#6EE7B7] bg-[#6EE7B7] text-[#1d2a4d]" : "border-white/40"}`}>
            {on && <Icon name="check" size={16} strokeWidth={3.2} />}
          </span>
          <span className="min-w-0 flex-1">
            {r.when === "daily" && <span className="block text-[12px] font-semibold text-white/60">Every day</span>}
            <span className={`block text-[16px] leading-snug font-semibold ${on ? "text-white/50 line-through" : ""}`}>{r.task}</span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <section aria-labelledby="pove-plan" className="mb-4 rounded-[28px] bg-[linear-gradient(160deg,#1d2a4d_0%,#24396b_75%,#136f58_150%)] p-5 text-white md:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)]"><Pove size={38} doctor /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold tracking-[0.08em] text-[#6EE7B7] uppercase">Your plan from Dr Pove</p>
          <h2 id="pove-plan" className="mt-0.5 font-display text-[22px] leading-tight font-bold">{headline}</h2>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-[#6EE7B7] transition-all" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
      </div>
      <p className="mt-2 flex items-center justify-between gap-2 text-[13px] text-white/70"><span>{count === total ? "All done. Well done." : `${count} of ${total} done`}</span><span className="font-semibold whitespace-nowrap">Day {view.day} of {view.days}</span></p>

      {urgent && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[#E0382A] p-3 text-[14px] font-semibold">
          <Icon name="alert" size={18} strokeWidth={2.4} className="mt-px shrink-0" />Dr Pove advised urgent care. If you haven&apos;t yet, call 112 or go to the nearest hospital.
        </p>
      )}
      {view.today.length > 0 && (
        <>
          <h3 className="mt-5 text-[13px] font-bold tracking-wide text-white/70 uppercase">Today</h3>
          <ul className="mt-2 flex flex-col gap-2">{view.today.map(row)}</ul>
        </>
      )}
      {view.week.length > 0 && (
        <>
          <h3 className="mt-5 text-[13px] font-bold tracking-wide text-white/70 uppercase">This week</h3>
          <ul className="mt-2 flex flex-col gap-2">{view.week.map(row)}</ul>
        </>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {summaryLink && <Link href={`/account/dr-pove/${callId}`} className="flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[15px] font-bold whitespace-nowrap text-[#1d2a4d]">See your summary <Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>}
        <Link href="/account/dr-pove" className="flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap text-white/75 hover:text-white"><Icon name="phone" size={15} strokeWidth={2.2} /> Feeling worse? Call again</Link>
      </div>
      <p className="mt-3 text-[12px] text-white/50">Guidance from an AI, not a human doctor. In an emergency, call 112.</p>
    </section>
  );
}
