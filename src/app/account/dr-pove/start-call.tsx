"use client";
import { useCallback, useState, type ReactNode } from "react";
import { Pove } from "@/app/check/pove";
import { SubmitButton } from "@/components/buttons";
import { Icon, type IconName } from "@/components/icons";
import { Sheet } from "@/components/landing/swipe";

type Action = (f: FormData) => void | Promise<void>;
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

function Step({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-[14.5px] leading-snug">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name={icon} size={16} strokeWidth={2.3} /></span>
      <span className="pt-1.5">{children}</span>
    </li>
  );
}

/** The pop-up behind Call or Chat: how it works, what to know, a tick, then Start. */
function StartSheet({ open, onClose, chat, action, guest, blocked, addHref, steps }: { open: boolean; onClose: () => void; chat: boolean; action: Action; guest: boolean; blocked: string | null; addHref: string; steps: ReactNode }) {
  const [agree, setAgree] = useState(false);
  const word = chat ? "chat" : "call";
  return (
    <Sheet open={open} onClose={onClose} title={chat ? "Chat with Pove" : "Call Pove"}>
      <ul className="flex flex-col gap-3">{steps}</ul>
      <div className="mt-4 rounded-[18px] bg-surface-2 p-4 text-[13px] leading-relaxed text-muted">
        <p><b className="text-ink">Pove is an AI, not a doctor.</b> His guidance isn&apos;t a diagnosis, and he never tells you to start, stop or change a medicine.</p>
        <p className="mt-1.5"><b className="text-act-text">Not for emergencies.</b> Chest pain, trouble breathing, fainting or heavy bleeding: call 112 or go to the nearest hospital.</p>
        <p className="mt-1.5">{guest ? <>You&apos;re not logged in, so Pove only knows what you tell him. Add your email afterwards to keep your plan.</> : <>Pove knows your health check and remembers your earlier {word}s.</>} We use {word}s to improve Pove; our team may read them without your name.</p>
      </div>
      {blocked ? (
        <>
          <p className="mt-4 text-[14px] font-semibold text-act-text">{blocked}</p>
          <a href={addHref} onClick={onClose} className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15.5px] font-bold text-white"><Icon name="plus" size={18} strokeWidth={2.4} />Add minutes</a>
        </>
      ) : (
        <form action={action} className="mt-4">
          {agree && <input type="hidden" name="agree" value="on" />}
          <button type="button" role="checkbox" aria-checked={agree} onClick={() => setAgree((a) => !a)}
            className={`flex w-full items-center gap-3 rounded-[16px] border-2 p-3 text-left text-[14.5px] font-semibold transition ${agree ? "border-brand bg-good-bg" : "border-line hover:border-line-strong"}`}>
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${agree ? "border-brand bg-brand text-white" : "border-line-strong bg-white"}`}>{agree && <Icon name="check" size={14} strokeWidth={3} />}</span>
            I understand, and I&apos;m ready to {chat ? "chat" : "talk"}
          </button>
          <SubmitButton disabled={!agree} className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15.5px] font-bold text-white transition disabled:opacity-40">
            <Icon name={chat ? "chat" : "phone"} size={18} strokeWidth={2.4} />{chat ? "Start the chat" : "Start the call"}
          </SubmitButton>
        </form>
      )}
    </Sheet>
  );
}

/**
 * The Pove card: time left, and two buttons, Call and Chat. Each opens a short pop-up that explains how
 * it works before starting. `credit` is seconds left; `price` 0 means calls are free.
 */
export function PoveStart({ callAction, chatAction, guest = false, on, credit, price, chatMinutes, freeMinutes, addHref = "#add", initial = null }: {
  callAction: Action; chatAction: Action; guest?: boolean; on: boolean; credit: number; price: number; chatMinutes: number; freeMinutes?: number; addHref?: string;
  /** Open this pop-up straight away (from the Call or Chat buttons on Home). */ initial?: "call" | "chat" | null;
}) {
  const [open, setOpen] = useState<null | "call" | "chat">(on ? initial : null);
  const close = useCallback(() => setOpen(null), []);
  const paid = price > 0;
  const chatCost = paid ? chatMinutes * 60 : 0;
  const mins = Math.floor(credit / 60), secs = credit % 60;
  const callBlocked = paid && credit < 60 ? "You need at least 1 minute to start a call." : null;
  const chatBlocked = paid && credit < chatCost ? `A chat needs ${chatMinutes} minutes. You have ${mins}.` : null;
  const tile = "flex min-h-[104px] flex-col items-start justify-between rounded-[20px] p-4 text-left transition active:scale-[.98] disabled:opacity-50";
  return (
    <section className="rounded-[26px] bg-surface p-4 shadow-[0_1px_2px_rgb(22_27_34/0.05),0_12px_32px_-18px_rgb(22_27_34/0.25)] ring-1 ring-line sm:p-5" aria-labelledby="pove-h">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF]"><Pove size={38} doctor /></span>
        <div className="min-w-0 flex-1">
          <h1 id="pove-h" className="text-[20px] leading-tight font-bold">Pove</h1>
          <p className="text-[12.5px] text-muted">Your AI health assistant</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">{paid ? "Time left" : "Each call"}</p>
          {paid
            ? <p className="font-display text-[20px] leading-tight font-bold tabular-nums" aria-label={`${mins} minutes ${secs} seconds left`}>{mins}<span className="text-[12.5px] font-semibold text-muted"> min </span>{String(secs).padStart(2, "0")}<span className="text-[12.5px] font-semibold text-muted"> s</span></p>
            : <p className="font-display text-[20px] leading-tight font-bold">{freeMinutes ?? 15}<span className="text-[12.5px] font-semibold text-muted"> min, free</span></p>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" disabled={!on} onClick={() => setOpen("call")} className={`${tile} bg-[#FFD166] text-ink`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70"><Icon name="phone" size={18} strokeWidth={2.4} /></span>
          <span><b className="block text-[16px]">Call</b><span className="block text-[12.5px] text-ink/70">Talk out loud</span></span>
        </button>
        <button type="button" disabled={!on} onClick={() => setOpen("chat")} className={`${tile} bg-[#136F58] text-white`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"><Icon name="chat" size={18} strokeWidth={2.4} /></span>
          <span><b className="block text-[16px]">Chat</b><span className="block text-[12.5px] text-white/75">Type your questions</span></span>
        </button>
      </div>
      {!on && <p className="mt-3 text-[13px] text-muted">Pove isn&apos;t switched on yet. Please check back soon.</p>}
      {paid && credit < 60 && on && <a href={addHref} className="mt-3 flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-surface-2 text-[14px] font-semibold"><Icon name="plus" size={16} strokeWidth={2.4} />Add minutes to start</a>}
      <p className="mt-3 text-center text-[11.5px] text-subtle">Pove is an AI, not a doctor. In an emergency, call 112.</p>

      <StartSheet open={open === "call"} onClose={close} chat={false} action={callAction} guest={guest} blocked={callBlocked} addHref={addHref} steps={<>
        <Step icon="mic">Talk out loud, like a phone call. You can type too.</Step>
        <Step icon="clock">{paid ? "You only use the time you talk. Most calls take 5 to 10 minutes." : `Each call is up to ${freeMinutes ?? 15} minutes.`}</Step>
        <Step icon="clipboard">At the end you get a written plan, and a doctor reviews it.</Step>
      </>} />
      <StartSheet open={open === "chat"} onClose={close} chat action={chatAction} guest={guest} blocked={chatBlocked} addHref={addHref} steps={<>
        <Step icon="chat">{paid ? <>Chat for as long as you need. It costs the same as a {chatMinutes}-minute call ({naira(chatMinutes * price)}).</> : "Chat for as long as you need."}</Step>
        <Step icon="clock">Reply at your own pace. If you go quiet for an hour, Pove writes your plan.</Step>
        <Step icon="clipboard">At the end you get a written plan, and a doctor reviews it.</Step>
      </>} />
    </section>
  );
}
