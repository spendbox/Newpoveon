"use client";
import Link from "next/link";
import { useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { MinutesSlider } from "@/components/minutes-slider";
import { topupAction } from "./actions";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Buy minutes for calls with a slider: 5 to 60, at the price per minute. */
export function AddMinutes({ price, need, className = "", chatMinutes }: { price: number; need?: boolean; className?: string; chatMinutes?: number }) {
  const [mins, setMins] = useState(10);
  return (
    <section id="add" className={`scroll-mt-20 rounded-[28px] border bg-surface p-5 sm:p-6 ${need ? "border-[#FFD166] ring-4 ring-[#FFD166]/40" : "border-line"} ${className}`} aria-labelledby="add-h">
      <h2 id="add-h" className="text-[20.5px] font-bold">Add minutes</h2>
      {need && <p className="mt-1 text-[13.5px] font-semibold text-act-text">You need at least 1 minute to start a call.</p>}
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">Pay for just what you need. {naira(price)} a minute. Minutes you don&apos;t use stay for next time.</p>
      <form action={topupAction} className="mt-4">
        <MinutesSlider value={mins} onChange={setMins} price={price} name="minutes" chatMinutes={chatMinutes} />
        <SubmitButton className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-primary-hover">Pay {naira(mins * price)}</SubmitButton>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-muted"><Icon name="lock" size={13} strokeWidth={2.2} />Paid securely with Paystack · <Link href="/terms#dr-pove" className="underline">Terms</Link></p>
      </form>
    </section>
  );
}
