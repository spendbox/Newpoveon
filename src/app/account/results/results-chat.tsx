"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";

type Msg = { role: "user" | "assistant"; text: string };
const KEY = (u: string) => `pv.chat.v1:${u}`;

/** Ask Dr Pove about your results, in writing. The chat stays on this phone until you start over. */
export function ResultsChat({ userKey, starters }: { userKey: string; starters: string[] }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read this phone's saved chat after mount
    try { const v = JSON.parse(localStorage.getItem(KEY(userKey)) ?? "[]"); if (Array.isArray(v)) setMsgs(v.slice(-30)); } catch { /* none saved */ }
  }, [userKey]);
  useEffect(() => {
    try { localStorage.setItem(KEY(userKey), JSON.stringify(msgs.slice(-30))); } catch { /* private mode */ }
    const el = list.current; if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, userKey]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setErr(null); setDraft(""); setBusy(true);
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs([...next, { role: "assistant", text: "" }]);
    let reply = "";
    try {
      const r = await fetch("/api/dr-pove/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next }) });
      if (!r.ok || !r.body) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error ?? "Dr Pove couldn't answer just now. Please try again.");
      }
      const reader = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (value) buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          try { const ev = JSON.parse(line); if (ev.t) { reply += ev.t; const shown = reply; setMsgs([...next, { role: "assistant", text: shown }]); } } catch { /* partial line */ }
        }
        if (done) break;
      }
      if (!reply.trim()) throw new Error("Dr Pove couldn't answer just now. Please try again.");
    } catch (e) {
      setMsgs(next.slice(0, -1));
      setDraft(q);
      setErr((e as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <section aria-labelledby="ask-pove" className="mb-6 overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface">
      <div className="flex items-center gap-3 bg-[linear-gradient(135deg,#eef3f9,#e3f1eb)] p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface shadow-sm"><Pove size={38} doctor talking={busy} /></span>
        <span className="min-w-0 flex-1">
          <h2 id="ask-pove" className="text-[17px] leading-tight font-bold">Ask Dr Pove about your results</h2>
          <span className="block text-[13px] text-muted">He knows your health check. Type a question.</span>
        </span>
        <Link href="/account/dr-pove" className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-white"><Icon name="phone" size={16} strokeWidth={2.2} />Call</Link>
      </div>
      <div ref={list} className="flex max-h-[420px] flex-col gap-2.5 overflow-y-auto p-4" aria-live="polite">
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {starters.map((s) => <button key={s} type="button" onClick={() => void ask(s)} className="min-h-[40px] rounded-full border border-line-strong px-3.5 text-left text-[14px] font-semibold hover:bg-surface-2">{s}</button>)}
          </div>
        )}
        {msgs.map((m, i) => (
          <p key={i} className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug whitespace-pre-line ${m.role === "user" ? "self-end rounded-br-md bg-ink text-white" : "self-start rounded-bl-md bg-surface-2"}`}>
            {m.text || <span className="inline-flex gap-1" aria-label="Dr Pove is typing">{[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${d * 150}ms` }} />)}</span>}
          </p>
        ))}
        {err && <p role="alert" className="rounded-xl bg-act-bg px-3 py-2 text-[14px] text-act-text">{err}</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void ask(draft); }} className="flex gap-2 border-t border-line p-3">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="For example: why is my heart age high?" aria-label="Your question for Dr Pove"
          className="min-h-[48px] min-w-0 flex-1 rounded-full border border-line-strong bg-surface px-4 text-[15px] outline-none focus:border-ink" />
        <button disabled={busy || !draft.trim()} aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-white disabled:opacity-40"><Icon name="arrowRight" size={20} strokeWidth={2.4} /></button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 text-[12px] text-subtle">
        <span>Dr Pove is an AI. Guidance, not a diagnosis. Emergency? Call 112.</span>
        {msgs.length > 0 && <button type="button" onClick={() => { setMsgs([]); setErr(null); }} className="font-semibold text-muted hover:text-ink">Start over</button>}
      </div>
    </section>
  );
}
