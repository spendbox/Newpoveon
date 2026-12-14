"use client";
import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { whatsappShareLink } from "@/lib/whatsapp";
import { IconPicker } from "./icon-picker";
import { createFamilyAction, inviteAction, type FormState } from "./actions";

const input = "min-h-[50px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-4 text-[16px] outline-none focus:border-primary";
const primary = "flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white disabled:opacity-60";

export function CreateFamilyForm({ then }: { then?: "add" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createFamilyAction, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {then && <input type="hidden" name="then" value={then} />}
      <label className="text-[15px] font-semibold" htmlFor="fam-name">Name your family</label>
      <input id="fam-name" name="name" required minLength={2} maxLength={40} placeholder="e.g. The Okafors" autoComplete="off" className={input} />
      <IconPicker />
      {state?.error && <p role="alert" className="text-[14px] font-semibold text-act-text">{state.error}</p>}
      <button disabled={pending} className={primary}>{pending ? "Creating…" : "Create family"}</button>
    </form>
  );
}

export function InviteForm({ familyId, familyName }: { familyId: string; familyName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteAction, null);
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="family" value={familyId} />
        <div>
          <label className="text-[14px] font-semibold" htmlFor="inv-email">Their email</label>
          <input id="inv-email" name="email" type="email" required autoComplete="off" placeholder="dad@example.com" className={`${input} mt-1`} />
        </div>
        <div>
          <label className="text-[14px] font-semibold" htmlFor="inv-label">What do you call them? <span className="font-normal text-subtle">(optional)</span></label>
          <input id="inv-label" name="label" maxLength={30} placeholder="e.g. Dad" autoComplete="off" className={`${input} mt-1`} />
        </div>
        {state?.error && <p role="alert" className="text-[14px] font-semibold text-act-text">{state.error}</p>}
        <button disabled={pending} className={primary}>{pending ? "Sending…" : "Send invitation"}</button>
      </form>
      {state?.link && (
        <div className="mt-4 rounded-[var(--radius-lg)] bg-good-bg p-4 text-good-text">
          <p className="font-semibold">{state.emailed ? `Invitation emailed to ${state.to}.` : "Invitation created."}</p>
          <p className="mt-1 text-[14px]">{state.emailed ? "You can also send the link yourself:" : "We couldn't send the email, so send them this link yourself:"} they must sign in with that same email to join.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(state.link!); setCopied(true); } catch { /* the link is shown below */ } }}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-ink"><Icon name={copied ? "check" : "plus"} size={14} strokeWidth={2.6} />{copied ? "Copied" : "Copy link"}</button>
            <a href={whatsappShareLink(`${familyName}: you're invited to join our family on Poveon. ${state.link}`)} target="_blank" rel="noopener noreferrer"
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-ink">Send on WhatsApp</a>
          </div>
          <p className="mt-2 text-[12px] break-all opacity-80">{state.link}</p>
        </div>
      )}
    </div>
  );
}
