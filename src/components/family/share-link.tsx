"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";

/**
 * A private link a grown-up family member opens on their own phone to fill in their own check.
 * No account and no email needed. The results come back to the person who sent it.
 */
export function ShareLink({ memberId, name, who }: { memberId: string; name: string; who?: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  async function make() {
    setError(null); setBusy(true);
    const r = await fetch("/api/family/invite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy(false);
    if (r?.ok && j?.url) setLink(j.url);
    else setError(j?.error ?? "Couldn't make a link. Please try again.");
  }
  const text = `Hi ${name}, I've set up a quick health check for you on Poveon. It takes about 6 minutes and shows your heart, blood pressure, sugar and more. ${who ? `${who} will see your results, so we can look after you together. ` : ""}${link ?? ""}`;
  return (
    <section className="rounded-[var(--radius-xl)] border border-line bg-primary-soft/50 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon name="link" size={18} strokeWidth={2.2} /> Send {name} a link to fill in themselves</h2>
      <p className="mt-1 text-[14px] text-muted">{name} opens it on their own phone, ticks to agree, and answers. No account and no email needed. Works once and lasts 14 days.</p>
      {!link ? (
        <button type="button" onClick={make} disabled={busy} className="mt-3 flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white disabled:opacity-60">{busy ? "Making…" : "Make the link"}</button>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <input readOnly aria-label="Private link" value={link} onFocus={(e) => e.target.select()} className="min-h-[46px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[14px]" />
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] items-center justify-center rounded-full bg-[#25D366] px-5 font-semibold whitespace-nowrap text-white">Send on WhatsApp</a>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }} className="flex min-h-[50px] items-center justify-center rounded-full border border-line-strong bg-surface px-5 font-semibold whitespace-nowrap">{copied ? "Copied" : "Copy link"}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-[14px] font-semibold text-act-text">{error}</p>}
    </section>
  );
}
