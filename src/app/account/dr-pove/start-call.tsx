"use client";
import { useEffect, useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { startCallAction } from "./actions";

const POINTS: { icon: "user" | "info" | "alert" | "heart" | "lock"; text: React.ReactNode }[] = [
  { icon: "user", text: <><b>Pove is an AI health assistant</b>, not a human doctor. It takes your history and gives guidance, but can&apos;t examine you.</> },
  { icon: "info", text: <>Its guidance is <b>not a diagnosis</b>. It never tells you to start, stop or change a medicine.</> },
  { icon: "alert", text: <><b>Not for emergencies.</b> For chest pain, trouble breathing, fainting, stroke signs or heavy bleeding, call 112 or go to the nearest hospital.</> },
  { icon: "heart", text: <>Pove knows your health check and remembers your earlier calls, so its advice fits you.</> },
  { icon: "lock", text: <>Your call is saved as text. We use calls to keep improving Pove, and our team may read them to check quality, without your name or contact details.</> },
];

/** Without an account, Pove only knows what you tell him (and remembers it once you save your care). */
const GUEST_POINT: (typeof POINTS)[number] = { icon: "heart", text: <>You&apos;re not logged in. Pove only knows what you tell him. <b>Add your email after the call</b> to keep your summary and checklist, and so he remembers you.</> };

/** The yellow Start button. Before the call: a short "please understand" with a round tick. */
export function StartCall({ disabled, action = startCallAction, guest = false, chat = false, note }: { disabled?: boolean; action?: (f: FormData) => void | Promise<void>; guest?: boolean; /** A text chat instead of a call. */ chat?: boolean; /** A line under the button, such as what a chat costs. */ note?: string }) {
  const points = (guest ? POINTS.map((p) => (p.icon === "heart" ? GUEST_POINT : p)) : POINTS).map((p) => (chat && p.icon === "lock" ? { ...p, text: <>Your chat is saved. We use chats to keep improving Pove, and our team may read them to check quality, without your name or contact details.</> } : p));
  const [open, setOpen] = useState(false);
  const [agree, setAgree] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} className={`flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[17px] font-bold transition disabled:opacity-50 ${chat ? "bg-white text-ink hover:bg-white/90" : "bg-[#FFD166] text-ink hover:bg-[#ffc94a]"}`}>
        <Icon name={chat ? "chat" : "phone"} size={20} strokeWidth={2.4} />{chat ? "Start a text chat" : "Start the call"}
      </button>
      {note && <p className="-mt-1 text-center text-[12.5px] text-white/70">{note}</p>}
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="pu-h">
          <button type="button" className="absolute inset-0 bg-[#161B22]/65" onClick={() => setOpen(false)} aria-label="Close" />
          <div className="relative max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-surface p-5 text-ink sm:rounded-[28px] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="pu-h" className="text-[22px] font-bold">Before you start</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2"><Icon name="close" size={18} strokeWidth={2.4} /></button>
            </div>
            <p className="mt-1 text-[14.5px] text-muted">Please understand this about Pove.</p>
            <ul className="mt-4 flex flex-col gap-3">
              {points.map((p, i) => (
                <li key={i} className="flex items-start gap-3 text-[15px] leading-snug">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${p.icon === "alert" ? "bg-act-bg text-act-text" : "bg-surface-2 text-ink"}`}><Icon name={p.icon} size={18} strokeWidth={2.2} /></span>
                  <span className="pt-1.5">{p.text}</span>
                </li>
              ))}
            </ul>
            <form action={action} className="mt-5">
              {agree && <input type="hidden" name="agree" value="on" />}
              <button type="button" role="checkbox" aria-checked={agree} onClick={() => setAgree((a) => !a)}
                className={`flex w-full items-center gap-3 rounded-[20px] border-2 p-3.5 text-left text-[15px] font-semibold transition ${agree ? "border-brand bg-good-bg" : "border-line hover:border-line-strong"}`}>
                <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${agree ? "border-brand bg-brand text-white" : "border-line-strong bg-white"}`}>
                  {agree && <Icon name="check" size={16} strokeWidth={3} />}
                </span>
                I understand, and I&apos;m ready to {chat ? "chat" : "talk"}
              </button>
              <SubmitButton disabled={!agree} className="mt-3 flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-ink px-6 text-[17px] font-bold text-white transition disabled:opacity-40">
                <Icon name={chat ? "chat" : "phone"} size={20} strokeWidth={2.4} />{chat ? "Start the chat" : "Start the call"}
              </SubmitButton>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
