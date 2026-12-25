"use client";
import { useActionState, useState } from "react";
import { whatsappShareLink } from "@/lib/whatsapp";
import { invitePatientAction, type InviteState } from "./actions";

const input = "min-h-[50px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-4 text-[15px] outline-none focus:border-primary";

export function InvitePatientForm({ doctor }: { doctor: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(invitePatientAction, null);
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input name="email" type="email" required placeholder="Patient's email" autoComplete="off" aria-label="Patient's email" className={input} />
        <input name="label" maxLength={40} placeholder="Name (optional)" autoComplete="off" aria-label="Patient's name" className={input} />
        <button disabled={pending} className="min-h-[50px] rounded-full bg-ink px-6 text-[15px] font-semibold text-white disabled:opacity-60">{pending ? "Sending…" : "Invite"}</button>
      </form>
      {state?.error && <p role="alert" className="mt-2 text-[13px] font-semibold text-act-text">{state.error}</p>}
      {state?.link && (
        <div className="mt-3 rounded-[var(--radius-md)] bg-good-bg p-4 text-good-text">
          <p className="font-semibold">{state.emailed ? `Invitation emailed to ${state.to}.` : `Invitation ready for ${state.to}.`}</p>
          <p className="mt-1 text-[13px]">You can also send the link yourself:</p>
          <input readOnly value={state.link} onFocus={(e) => e.target.select()} aria-label="Invitation link" className="mt-2 min-h-[44px] w-full rounded-[var(--radius-md)] border border-line bg-surface px-3 text-[12.5px] text-ink" />
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={whatsappShareLink(`Dr ${doctor} has invited you to Poveon, where you can message your doctor and share your health check: ${state.link}`)} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center rounded-full bg-[#25D366] px-5 font-semibold text-white">Send on WhatsApp</a>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(state.link!); setCopied(true); }} className="min-h-[44px] rounded-full border border-line-strong bg-surface px-5 font-semibold text-ink">{copied ? "Copied" : "Copy link"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
