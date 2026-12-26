"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { loadMe, rememberMe } from "@/lib/storage";
import { MinutesSlider } from "@/components/minutes-slider";
import { ProgressButton } from "@/components/motion";

/**
 * Pick minutes and pay to talk to Pove, with no account. Someone not logged in gives an email for
 * the Paystack receipt (remembered on this device, so creating an account later is one tap).
 */
export function MinutesPicker({ price, signedIn, dark = false, id, cta = "Pay and talk to Pove", chatMinutes, org }: { price: number; signedIn: boolean; dark?: boolean; id?: string; cta?: string; chatMinutes?: number; /** On an organisation's page (Poveon Network): its code, so its price applies. */ org?: string }) {
  const [m, setM] = useState(10);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const me = loadMe();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after mount
    if (me?.email) setEmail(me.email);
  }, []);
  const okEmail = signedIn || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const sub = dark ? "text-white/70" : "text-muted";

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!okEmail) {
      // Point at the email field instead of a greyed-out button.
      setEmailHint(true);
      const el = emailRef.current;
      el?.focus();
      el?.classList.remove("mx-shake"); void el?.offsetWidth; el?.classList.add("mx-shake");
      return;
    }
    setBusy(true);
    setError(null);
    if (!signedIn) rememberMe({ email });
    const r = await fetch("/api/dr-pove/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ minutes: m, email, ...(org ? { org } : {}) }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : { error: "You seem to be offline." };
    if (d.url) { window.location.href = d.url; return; }
    setBusy(false);
    setError(d.error ?? "Something went wrong. Please try again.");
  }

  return (
    <form onSubmit={pay} noValidate data-pay className={`rounded-[28px] p-5 md:p-6 ${dark ? "bg-[#17231f]/85 ring-1 ring-white/15 backdrop-blur" : "bg-surface shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-line"}`}>
      <MinutesSlider value={m} onChange={setM} price={price} dark={dark} chatMinutes={chatMinutes} />
      {!signedIn && (
        <label className="mt-4 block">
          <span className={`text-[12.5px] font-semibold ${sub}`}>Your email, for the receipt</span>
          <input ref={emailRef} id={id ? `${id}-email` : undefined} type="email" aria-invalid={emailHint && !okEmail ? true : undefined} autoComplete="email" inputMode="email" required value={email} onChange={(e) => { setEmail(e.target.value); setEmailHint(false); }} placeholder="you@example.com"
            className={`mt-1.5 block min-h-[50px] w-full rounded-xl px-4 text-[15px] outline-none focus:ring-2 focus:ring-[#1F9A78] ${emailHint && !okEmail ? "ring-2 ring-[#E0492B]" : ""} ${dark ? "bg-white/10 text-white placeholder:text-white/40" : "bg-surface-2 text-ink placeholder:text-subtle"}`} />
          {emailHint && !okEmail && <span role="alert" className={`mt-1.5 block text-[12.5px] font-semibold ${dark ? "text-[#FFB4A2]" : "text-act-text"}`}>Add your email so we can send your receipt.</span>}
        </label>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-act-bg px-3 py-2 text-[13px] font-semibold text-act-text">{error}</p>}
      <ProgressButton type="submit" busy={busy} busyLabel="Opening secure payment…"
        className="mt-4 min-h-[62px] rounded-2xl bg-[linear-gradient(160deg,#2FB08C,#136F58)] px-4 text-[16.5px] font-bold text-white shadow-[0_16px_32px_-14px_rgb(19_111_88/0.9)] hover:brightness-105 active:scale-[0.97]">
        <Icon name="mic" size={21} strokeWidth={2.4} /> {cta}
      </ProgressButton>
      <p className={`mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] ${dark ? "text-white/60" : "text-subtle"}`}>
        <Icon name="lock" size={14} strokeWidth={2.2} /> {signedIn ? "Minutes go to your account" : "No account needed to start"} · Paid securely with Paystack
      </p>
    </form>
  );
}
