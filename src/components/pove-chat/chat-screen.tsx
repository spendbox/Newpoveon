"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { CHAT_MAX_MESSAGES, userMessages, type Turn } from "@/lib/pove-call/util";

type Ev = { t?: string; done?: boolean; emergency?: boolean; end?: boolean; error?: string };

/**
 * A text chat with Pove: the patient types, Pove's reply appears as he writes it. When Pove has given
 * his advice (or the patient taps Finish), the chat closes and the written plan is made, as after a call.
 */
export function ChatScreen({ id, initial }: { id: string; initial: Turn[] }) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advised, setAdvised] = useState(false);
  const [emergency, setEmergency] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const sent = userMessages(turns);
  const left = Math.max(0, CHAT_MAX_MESSAGES - sent);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [turns, advised]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || busy || finishing || left === 0) return;
    setBusy(true);
    setError(null);
    setDraft("");
    const now = new Date().toISOString();
    setTurns((t) => [...t, { role: "user", text, at: now }, { role: "assistant", text: "", at: now }]);
    const undo = (msg: string) => {
      setTurns((t) => t.slice(0, -2));
      setDraft(text);
      setError(msg);
    };
    try {
      const r = await fetch("/api/dr-pove/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, text }) });
      if (!r.ok || !r.body) {
        const d = (await r.json().catch(() => ({}))) as Ev;
        undo(d.error ?? "Something went wrong. Please try again.");
        return;
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = "", reply = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as Ev;
          if (ev.t) {
            reply += ev.t;
            const shown = reply;
            setTurns((t) => [...t.slice(0, -1), { role: "assistant", text: shown, at: now }]);
          }
          if (ev.done) {
            if (ev.emergency) setEmergency(true);
            if (ev.end) setAdvised(true);
          }
        }
      }
      if (!reply) undo("Pove didn't answer. Please try again.");
    } catch {
      undo("You seem to be offline. Please try again.");
    } finally {
      setBusy(false);
      box.current?.focus();
    }
  }

  async function finish() {
    if (finishing) return;
    setFinishing(true);
    setError(null);
    const r = await fetch("/api/dr-pove/end", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (!r?.ok) { setFinishing(false); setError("Couldn't finish the chat. Please try again."); return; }
    router.refresh();
  }

  return (
    <section className="flex h-[calc(100dvh-170px)] min-h-[480px] flex-col overflow-hidden rounded-[28px] bg-surface ring-1 ring-line" aria-label="Chat with Pove">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF]"><Pove size={34} happy /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <b className="block text-[16px]">Pove</b>
          <span className="block text-[12.5px] text-muted">{busy ? "Typing…" : "AI health assistant · a doctor reviews every chat"}</span>
        </span>
        {sent > 0 && !finishing && (
          <button type="button" onClick={finish} className="min-h-[40px] shrink-0 rounded-full bg-surface-2 px-4 text-[14px] font-semibold hover:bg-line">Finish</button>
        )}
      </header>

      <div ref={list} className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-ground px-3 py-4 sm:px-5" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={`max-w-[85%] rounded-[22px] px-4 py-2.5 text-[15.5px] leading-relaxed whitespace-pre-line shadow-[0_6px_18px_-14px_rgb(0_0_0/0.4)] ${t.role === "user" ? "self-end rounded-br-md bg-[#136F58] text-white" : "self-start rounded-bl-md bg-surface text-ink"}`}>
            {t.text || <span className="inline-flex gap-1 py-1.5" aria-label="Pove is typing">{[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-subtle" style={{ animationDelay: `${d * 0.15}s` }} />)}</span>}
          </div>
        ))}
        {emergency && (
          <a href="tel:112" className="mt-1 flex items-center gap-3 rounded-2xl bg-act-bg px-4 py-3 font-bold text-act-text"><Icon name="phone" size={20} strokeWidth={2.4} />This may be an emergency. Call 112 now.</a>
        )}
        {(advised || left === 0) && !finishing && (
          <div className="mt-2 rounded-[22px] bg-surface p-4 ring-1 ring-line">
            <p className="text-[15px] font-semibold">{left === 0 ? "You've reached the message limit for this chat." : "Pove has given his advice."}</p>
            <p className="mt-1 text-[14px] text-muted">Get your written plan and checklist. A doctor will review your chat.</p>
            <button type="button" onClick={finish} className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[16px] font-bold text-white"><Icon name="clipboard" size={19} strokeWidth={2.3} />Get my written plan</button>
            {left > 0 && <p className="mt-2 text-center text-[13px] text-muted">Or keep typing if you have more questions.</p>}
          </div>
        )}
        {finishing && <p role="status" className="mt-2 self-center rounded-full bg-surface px-4 py-2 text-[14px] font-semibold">Writing your plan… this can take a minute.</p>}
      </div>

      {error && <p role="alert" className="bg-act-bg px-4 py-2 text-[14px] font-semibold text-act-text">{error}</p>}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-surface p-3">
        <label className="sr-only" htmlFor="chat-box">Message Pove</label>
        <textarea id="chat-box" ref={box} value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={1200} disabled={finishing || left === 0}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); void send(); } }}
          placeholder={left === 0 ? "Message limit reached" : "Type your message"} className="max-h-36 min-h-[48px] min-w-0 flex-1 resize-none rounded-[24px] border border-line-strong bg-surface px-4 py-3 text-[16px] outline-none focus:ring-2 focus:ring-[#1F9A78] disabled:opacity-50" />
        <button type="submit" disabled={!draft.trim() || busy || finishing || left === 0} aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#136F58] text-white transition active:scale-95 disabled:opacity-40"><Icon name="arrowRight" size={22} strokeWidth={2.6} /></button>
      </form>
      <p className="bg-surface px-4 pb-2 text-center text-[11.5px] text-subtle">{left <= 10 ? `${left} message${left === 1 ? "" : "s"} left · ` : ""}Pove is an AI, not a doctor. In an emergency, call 112.</p>
    </section>
  );
}
