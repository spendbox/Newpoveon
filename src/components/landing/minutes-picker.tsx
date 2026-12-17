"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { loadMe, rememberMe } from "@/lib/storage";
import { MinutesSlider } from "@/components/minutes-slider";
import { ProgressButton } from "@/components/motion";

/**
 * Pick minutes and pay to talk to Dr. Pove, with no account. Someone not logged in gives an email for
 * the Paystack receipt (remembered on this device, so creating an account later is one tap).
 */
export function MinutesPicker({ price, signedIn, dark = false, id, cta = "Pay and talk to Dr. Pove" }: { price: number; signedIn: boolean; dark?: boolean; id?: string; cta?: string }) {
  const [m, setM] = useState(10);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const me = loadMe();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after mount
    if (me?.email) setEmail(me.email);
  }, []);
  const okEmail = signedIn || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const sub = dark ? "text-white/70" : "text-muted";

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!okEmail || busy) return;
    setBusy(true);
    setError(null);
    if (!signedIn) rememberMe({ email });
    const r = await fetch("/api/dr-pove/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ minutes: m, email }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: "You seem to be offline." };
    if (d.url) { window.location.href = d.url; return; }
    setBusy(false);
    setError(d.error ?? "Something went wrong. Please try again.");
  }

  return (
    <form onSubmit={pay} className={`rounded-[28px] p-5 md:p-6 ${dark ? "bg-[#17231f]/85 ring-1 ring-white/15 backdrop-blur" : "bg-surface shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-line"}`}>
      <MinutesSlider value={m} onChange={setM} price={price} dark={dark} />
      {!signedIn && (
        <label className="mt-4 block">
          <span className={`text-[13px] font-semibold ${sub}`}>Your email, for the receipt</span>
          <input id={id ? `${id}-email` : undefined} type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
            className={`mt-1.5 block min-h-[50px] w-full rounded-xl px-4 text-[16px] outline-none focus:ring-2 focus:ring-[#1F9A78] ${dark ? "bg-white/10 text-white placeholder:text-white/40" : "bg-surface-2 text-ink placeholder:text-subtle"}`} />
        </label>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-act-bg px-3 py-2 text-[14px] font-semibold text-act-text">{error}</p>}
      <div className="mt-4"><ProgressButton type="submit" busy={busy} busyLabel="Opening payment…" disabled={!okEmail} className="mx-mag rounded-2xl bg-[linear-gradient(160deg,#2FB08C,#136F58)] text-[18px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(19_111_88/0.8)] active:scale-[0.98] disabled:opacity-60">
        <Icon name="phone" size={21} strokeWidth={2.4} /> {cta}
      </ProgressButton></div>
      <p className={`mt-3 flex items-center justify-center gap-1.5 text-center text-[12.5px] ${dark ? "text-white/60" : "text-subtle"}`}>
        <Icon name="lock" size={14} strokeWidth={2.2} /> {signedIn ? "Minutes go to your account" : "No account needed to start"} · Paid securely with Paystack
      </p>
    </form>
  );
}
