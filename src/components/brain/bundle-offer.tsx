"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** "Unlock all five": one payment for the full results of every brain game, for good. */
export function BundleOffer({ price, guest }: { price: number; guest: boolean }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const buy = async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/brain/unlock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ game: "memory", bundle: true, back: "/brain", email }) });
      const j = (await r.json()) as { url?: string; error?: string };
      if (j.url) { window.location.href = j.url; return; }
      setErr(j.error ?? "Something went wrong. Please try again.");
    } catch { setErr("No connection. Please try again."); }
    setBusy(false);
  };
  return (
    <section className="relative mt-5 overflow-hidden rounded-[var(--radius-xl)] bg-[#136f58] p-5 text-white">
      <span aria-hidden className="absolute -top-12 -right-10 size-40 rounded-full bg-white/8" />
      <p className="relative inline-flex items-center gap-1.5 rounded-full bg-[#FFD166] px-3 py-1 text-[12px] font-bold text-ink"><Icon name="lock" size={13} strokeWidth={2.6} />All 5 games</p>
      <h2 className="relative mt-3 text-[20.5px] leading-tight font-bold">Unlock every full result</h2>
      <p className="relative mt-1 text-[13.5px] text-white/85">Your percentile, how you did in each round, and your progress chart in all five games, for every play from now on. One payment of {naira(price)}.</p>
      {guest && <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email for your receipt" className="relative mt-3 min-h-[48px] w-full rounded-[var(--radius-md)] border-0 bg-white px-3.5 text-[15px] text-ink" />}
      <button type="button" onClick={buy} disabled={busy || (guest && !email.includes("@"))} className="relative mt-3 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-white px-5 text-[15px] font-bold text-ink disabled:opacity-60">
        {busy ? "Opening payment…" : `Unlock all 5 for ${naira(price)}`}
      </button>
      {err && <p role="alert" className="relative mt-2 text-[12.5px] font-semibold text-[#FFD166]">{err}</p>}
    </section>
  );
}
