"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { loadMe, rememberMe } from "@/lib/storage";

/**
 * Pick minutes and pay to talk to Dr Pove, with no account. Someone not logged in gives an email for
 * the Paystack receipt (remembered on this device, so creating an account later is one tap).
 */
export function MinutesPicker({ price, signedIn, dark = false, id, cta = "Pay and talk to Dr Pove" }: { price: number; signedIn: boolean; dark?: boolean; id?: string; cta?: string }) {
  const [m, setM] = useState(10);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const me = loadMe();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after mount
    if (me?.email) setEmail(me.email);
  }, []);
  const quick = [5, 10, 15, 30];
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
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className={`text-[13px] font-semibold ${sub}`}>How long do you want?</p>
          <p className="mt-1 font-display text-[40px] leading-none font-bold tabular-nums">{m}<span className={`ml-1.5 text-[17px] font-semibold ${sub}`}>min</span></p>
        </div>
        <div className="text-right">
          <p className={`text-[13px] font-semibold ${sub}`}>You pay</p>
          <p className="mt-1 font-display text-[28px] leading-none font-bold tabular-nums">₦{(m * price).toLocaleString("en-NG")}</p>
        </div>
      </div>
      <input type="range" min={5} max={60} step={1} value={m} onChange={(e) => setM(+e.target.value)} aria-label="Minutes" className="mt-5 w-full accent-[#1F9A78]" />
      <div className="mt-3 grid grid-cols-4 gap-2">
        {quick.map((q) => (
          <button key={q} type="button" onClick={() => setM(q)} aria-pressed={m === q}
            className={`rounded-xl py-2 text-sm font-semibold transition ${m === q ? "bg-[#1F9A78] text-white" : dark ? "bg-white/10 text-white hover:bg-white/15" : "bg-surface-2 text-ink hover:bg-line"}`}>{q} min</button>
        ))}
      </div>
      {!signedIn && (
        <label className="mt-4 block">
          <span className={`text-[13px] font-semibold ${sub}`}>Your email, for the receipt</span>
          <input id={id ? `${id}-email` : undefined} type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
            className={`mt-1.5 block min-h-[50px] w-full rounded-xl px-4 text-[16px] outline-none focus:ring-2 focus:ring-[#1F9A78] ${dark ? "bg-white/10 text-white placeholder:text-white/40" : "bg-surface-2 text-ink placeholder:text-subtle"}`} />
        </label>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-act-bg px-3 py-2 text-[14px] font-semibold text-act-text">{error}</p>}
      <button type="submit" disabled={!okEmail || busy} className="mt-4 flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[linear-gradient(160deg,#2FB08C,#136F58)] text-[18px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(19_111_88/0.8)] transition active:scale-[0.98] disabled:opacity-60">
        <Icon name="phone" size={21} strokeWidth={2.4} /> {busy ? "Opening payment…" : cta}
      </button>
      <p className={`mt-3 flex items-center justify-center gap-1.5 text-center text-[12.5px] ${dark ? "text-white/60" : "text-subtle"}`}>
        <Icon name="lock" size={14} strokeWidth={2.2} /> {signedIn ? "Minutes go to your account" : "No account needed to start"} · Paid securely with Paystack
      </p>
    </form>
  );
}
