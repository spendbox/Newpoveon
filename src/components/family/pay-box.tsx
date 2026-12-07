"use client";
import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { Icon } from "@/components/icons";

/** Start paying for a family member's month on Paystack. */
export async function payForMember(memberId: string): Promise<string | null> {
  const r = await fetch("/api/family/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId }) }).catch(() => null);
  const j = await r?.json().catch(() => null);
  if (r?.ok && j?.authorizationUrl) {
    window.location.assign(j.authorizationUrl);
    return null;
  }
  return j?.error ?? "We couldn't start the payment. Please try again.";
}

/** "Start Mama's checks": shown when a family member's month isn't paid. */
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
