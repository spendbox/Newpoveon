"use client";
import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { Icon } from "@/components/icons";

/** Answers filled in before paying. They go with the payment and are saved once it's confirmed. */
export type PendingAnswers = { kind: string; mode: string; data: unknown };
export type Wall = { price: number; renew: boolean; entries: PendingAnswers[] };

/** Start paying for a family member's month on Paystack. */
export async function payForMember(memberId: string, entries?: PendingAnswers[]): Promise<string | null> {
  const r = await fetch("/api/family/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId, entries }) }).catch(() => null);
  const j = await r?.json().catch(() => null);
  if (r?.ok && j?.authorizationUrl) {
    window.location.assign(j.authorizationUrl);
    return null;
  }
  return j?.error ?? "We couldn't start the payment. Please try again.";
}

/** "Start Mom's checks": shown when a family member's month isn't paid. */
export function PayBox({ memberId, name, price, renew = false, ended }: { memberId: string; name: string; price: number; renew?: boolean; ended?: string | null }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="rounded-[var(--radius-xl)] bg-ink p-6 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-sun text-ink"><Icon name={renew ? "calendar" : "family"} size={22} strokeWidth={2} /></span>
      <h2 className="mt-4 text-2xl font-bold text-white">{renew ? `Renew ${name}'s month` : `Start ${name}'s checks`}</h2>
      <p className="mt-2 text-[15px] text-white/75">
        {renew && ended ? `${name}'s month ended on ${ended}. ` : ""}
        ₦{price.toLocaleString("en-NG")} covers {name} for a month: run any check that fits their age, as often as you like, and keep everything saved. Nothing renews automatically.
      </p>
      {error && <div className="mt-4"><Notice tone="warn">{error}</Notice></div>}
      <Button variant="secondary" className="mt-5" iconRight="arrowRight" onClick={async () => setError(await payForMember(memberId))}>
        {renew ? `Renew for ₦${price.toLocaleString("en-NG")}` : `Pay ₦${price.toLocaleString("en-NG")}`}
      </Button>
    </section>
  );
}

/** The pay screen after the answers are filled in. Nothing is charged before this point. */
export function Paywall({ memberId, name, wall, onBack }: { memberId: string; name: string; wall: Wall; onBack?: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const price = `₦${wall.price.toLocaleString("en-NG")}`;
  const perks = [`See ${name}'s results now`, "Saved to your family record", "Access to all the Poveon health tools", `Every check that fits ${name}'s age, for a month`, "Nothing renews automatically"];
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-xl)] bg-ink p-6 text-white md:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/40" />
      <span className="relative flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-sun text-ink"><Icon name="lock" size={22} strokeWidth={2} /></span>
      <h2 className="relative mt-4 text-2xl font-bold text-white md:text-3xl">{name}&apos;s answers are ready</h2>
      <p className="relative mt-2 text-[15px] text-white/75">{wall.renew ? `${name}'s month has ended. ` : ""}Pay {price} to unlock the results. Your answers are kept with the payment, so there&apos;s nothing to fill in again.</p>
      <ul className="relative mt-5 grid gap-2.5">
        {perks.map((p) => (
          <li key={p} className="flex items-start gap-3 text-[15px]">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-sun"><Icon name="check" size={14} strokeWidth={3} /></span>{p}
          </li>
        ))}
      </ul>
      {error && <div className="relative mt-4"><Notice tone="warn">{error}</Notice></div>}
      <div className="relative mt-6 flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={busy} iconRight="arrowRight" onClick={async () => { setBusy(true); const e = await payForMember(memberId, wall.entries); setError(e); if (e) setBusy(false); }}>
          {`Pay ${price} and see results`}
        </Button>
        {onBack && <button type="button" onClick={onBack} className="min-h-[44px] px-2 text-sm font-semibold whitespace-nowrap text-white/70 hover:text-white">Change answers</button>}
      </div>
    </section>
  );
}
