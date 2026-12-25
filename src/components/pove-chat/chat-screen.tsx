"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { CHAT_MAX_MESSAGES, userMessages, type Turn } from "@/lib/pove-call/util";

type Ev = { t?: string; done?: boolean; emergency?: boolean; end?: boolean; error?: string };

/**
 * A text chat with Pove: the patient types, Pove's reply appears as he writes it. When Pove has given
 * his advice (or the patient taps Finish), the chat closes and the written plan is made, as after a call.
 */
export function ChatScreen({ id, initial, back = "/account/dr-pove" }: { id: string; initial: Turn[]; /** The Pove page to go back to. */ back?: string }) {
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
    <section className="fixed inset-0 z-[70] flex flex-col bg-[linear-gradient(180deg,#eef3f9_0%,#e3f1eb_100%)] text-ink" aria-label="Chat with Pove">
      <header className="shrink-0 border-b border-black/5 bg-surface/85 pt-[max(env(safe-area-inset-top),0px)] backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center gap-3 px-3">
          <Link href={back} aria-label="Back to Pove. Your chat stays open." className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface-2"><Icon name="arrowLeft" size={20} strokeWidth={2.4} /></Link>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF]"><Pove size={32} happy /></span>
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block text-[15px]">Pove</b>
            <span className={`block text-[12px] ${busy ? "font-semibold text-brand" : "text-muted"}`}>{busy ? "Typing…" : finishing ? "Writing your plan…" : "AI health assistant"}</span>
          </span>
          {sent > 0 && !finishing && (
            <button type="button" onClick={finish} className="min-h-[38px] shrink-0 rounded-full bg-[#EAF4EF] px-4 text-[13px] font-bold text-[#136F58] hover:bg-[#dcefe6]">Finish</button>
          )}
        </div>
      </header>

      <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-3 py-4 sm:px-5">
          <p className="mb-2 flex items-center gap-1.5 self-center rounded-full bg-surface/70 px-3 py-1 text-[11.5px] font-semibold text-muted"><Icon name="shield" size={12} strokeWidth={2.4} />A licensed doctor reviews every chat</p>
          {turns.map((t, i) => (
            <div key={i} className={`max-w-[84%] rounded-[20px] px-4 py-2.5 text-[14.5px] leading-relaxed whitespace-pre-line ${t.role === "user" ? "self-end rounded-br-[6px] bg-[#136F58] text-white" : "self-start rounded-bl-[6px] bg-surface text-ink shadow-[0_4px_14px_-10px_rgb(22_27_34/0.35)]"}`}>
              {t.text || <span className="inline-flex gap-1 py-1.5" aria-label="Pove is typing">{[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-subtle" style={{ animationDelay: `${d * 0.15}s` }} />)}</span>}
            </div>
          ))}
          {emergency && (
            <a href="tel:112" className="mt-1 flex items-center gap-3 rounded-[20px] bg-act-bg px-4 py-3 text-[14px] font-bold text-act-text"><Icon name="phone" size={18} strokeWidth={2.4} />This may be an emergency. Call 112 now.</a>
          )}
          {(advised || left === 0) && !finishing && (
            <div className="mt-3 rounded-[22px] bg-surface p-4 shadow-[0_10px_30px_-18px_rgb(22_27_34/0.4)]">
              <p className="text-[14.5px] font-bold">{left === 0 ? "You've reached the message limit." : "Pove has given his advice."}</p>
              <p className="mt-0.5 text-[13px] text-muted">Get your written plan and checklist. A doctor will review your chat.</p>
              <button type="button" onClick={finish} className="mt-3 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-bold text-white transition active:scale-[.98]"><Icon name="clipboard" size={18} strokeWidth={2.3} />Get my written plan</button>
              {left > 0 && <p className="mt-2 text-center text-[12px] text-muted">Or keep typing if you have more questions.</p>}
            </div>
          )}
          {finishing && <p role="status" className="mt-3 flex items-center gap-2 self-center rounded-full bg-surface px-4 py-2 text-[13px] font-semibold"><span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden />Writing your plan… this can take a minute.</p>}
        </div>
      </div>

      <div className="shrink-0 pb-[max(env(safe-area-inset-bottom),10px)]">
        <div className="mx-auto w-full max-w-2xl px-3">
          {error && <p role="alert" className="mb-2 rounded-2xl bg-act-bg px-4 py-2 text-[13px] font-semibold text-act-text">{error}</p>}
          <form onSubmit={send} className="flex items-end gap-2 rounded-[26px] bg-surface p-1.5 pl-4 shadow-[0_10px_30px_-14px_rgba(22,27,34,0.4)] ring-1 ring-line focus-within:ring-2 focus-within:ring-[#1F9A78]">
            <label className="sr-only" htmlFor="chat-box">Message Pove</label>
            <textarea id="chat-box" ref={box} value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={1200} disabled={finishing || left === 0}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); void send(); } }}
              placeholder={left === 0 ? "Message limit reached" : "Type your message"} className="max-h-36 min-h-[44px] min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-snug !outline-none [field-sizing:content] disabled:opacity-50" />
            <button type="submit" disabled={!draft.trim() || busy || finishing || left === 0} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#136F58] text-white transition active:scale-95 disabled:opacity-40"><Icon name="arrowRight" size={20} strokeWidth={2.6} /></button>
          </form>
          <p className="mt-2 text-center text-[11px] text-subtle">{left <= 10 ? `${left} message${left === 1 ? "" : "s"} left · ` : ""}Pove is an AI, not a doctor. In an emergency, call 112.</p>
        </div>
      </div>
    </section>
  );
}
