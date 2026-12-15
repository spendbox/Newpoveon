"use client";
import Link from "next/link";
import { useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { MAX_TOPUP, MIN_TOPUP } from "@/lib/pove-call/util";
import { topupAction } from "./actions";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const pct = (m: number) => ((m - MIN_TOPUP) / (MAX_TOPUP - MIN_TOPUP)) * 100;

/** Buy minutes for calls with a slider: 5 to 60, at the price per minute. */
export function AddMinutes({ price, need, className = "" }: { price: number; need?: boolean; className?: string }) {
  const [mins, setMins] = useState(10);
  const fill = pct(mins);
  const usual = pct(10); // 5 to 10 minutes: what a consultation usually takes
  return (
    <section id="add" className={`scroll-mt-20 rounded-[28px] border bg-surface p-5 sm:p-6 ${need ? "border-[#FFD166] ring-4 ring-[#FFD166]/40" : "border-line"} ${className}`} aria-labelledby="add-h">
      <h2 id="add-h" className="text-[22px] font-bold">Add minutes</h2>
      {need && <p className="mt-1 text-[14.5px] font-semibold text-act-text">You need at least 1 minute to start a call.</p>}
      <p className="mt-1 text-[14.5px] leading-relaxed text-muted">Pay for just what you need. {naira(price)} a minute. Minutes you don&apos;t use stay for next time.</p>
      <form action={topupAction} className="mt-4">
        <div className="text-center">
          <p className="font-display text-[44px] leading-none font-extrabold tabular-nums">{mins} <span className="text-[18px] font-bold text-muted">minutes</span></p>
          <p className="mt-1.5 text-[20px] font-bold tabular-nums text-brand">{naira(mins * price)}</p>
        </div>
        <div className="relative mt-2">
          <div aria-hidden className="absolute inset-x-0 top-[17px] h-[10px] rounded-full bg-line" />
          <div aria-hidden className="absolute top-[17px] h-[10px] rounded-full bg-brand/25" style={{ left: 0, width: `${usual}%` }} />
          <div aria-hidden className="absolute top-[17px] left-0 h-[10px] rounded-full bg-ink transition-[width] duration-75" style={{ width: `${fill}%` }} />
          <input type="range" name="minutes" min={MIN_TOPUP} max={MAX_TOPUP} step={1} value={mins} onChange={(e) => setMins(Number(e.target.value))}
            aria-label="Minutes to add" aria-valuetext={`${mins} minutes, ${naira(mins * price)}`} className="pv-mins" />
        </div>
        <div className="flex justify-between text-[12.5px] font-semibold text-muted">
          <span>{MIN_TOPUP} min</span><span className="text-brand">Usual: 5 to 10 min</span><span>{MAX_TOPUP} min</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[5, 10, 15, 30].map((m) => (
            <button key={m} type="button" onClick={() => setMins(m)} aria-pressed={mins === m}
              className={`flex min-h-[40px] items-center justify-center rounded-full px-2 text-center text-[14px] font-semibold transition ${mins === m ? "bg-ink text-white" : "bg-surface-2 text-ink hover:bg-line"}`}>{m} min</button>
          ))}
        </div>
        <SubmitButton className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16.5px] font-bold text-white hover:bg-primary-hover">Pay {naira(mins * price)}</SubmitButton>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[12.5px] text-muted"><Icon name="lock" size={13} strokeWidth={2.2} />Paid securely with Paystack · <Link href="/terms#dr-pove" className="underline">Terms</Link></p>
      </form>
    </section>
  );
}
