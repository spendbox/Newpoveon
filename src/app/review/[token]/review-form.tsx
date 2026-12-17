"use client";
import { useMemo, useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { parseRx } from "@/lib/doctors/rx";
import { submitReviewAction } from "./actions";

const SHORT = ["od", "bd", "tds", "qds", "nocte", "mane", "prn", "stat", "ac", "pc", "po", "im", "5/7", "2/52", "3/12"];

/** Agree or change, a note for the patient, and a prescription read back in plain English as they type. */
export function ReviewForm({ token, initial, reviewed, doctor }: { token: string; initial: { agree: boolean | null; notes: string; prescription: string }; reviewed: boolean; doctor: string }) {
  const [agree, setAgree] = useState(initial.agree !== false);
  const [rx, setRx] = useState(initial.prescription);
  const [notes, setNotes] = useState(initial.notes);
  const lines = useMemo(() => parseRx(rx), [rx]);
  const label = reviewed ? "Save changes" : lines.length ? "Confirm and send prescription" : "Confirm review";
  return (
    <form action={submitReviewAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="agree" value={agree ? "yes" : "no"} />
      <div role="radiogroup" aria-label="Your decision" className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
        {([[true, "Agree with plan"], [false, "Change the plan"]] as const).map(([v, l]) => (
          <button key={l} type="button" role="radio" aria-checked={agree === v} onClick={() => setAgree(v)}
            className={`min-h-[44px] rounded-xl px-2 text-[14.5px] font-semibold transition ${agree === v ? (v ? "bg-[#136F58] text-white shadow-sm" : "bg-[#B4412B] text-white shadow-sm") : "text-muted hover:text-ink"}`}>
            {l}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[14px] font-semibold">Note for the patient{agree ? <span className="font-normal text-muted"> (optional)</span> : <span className="font-normal text-[#B4412B]"> (say what you&apos;d change)</span>}</span>
        <textarea name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={4000} required={!agree}
          placeholder={agree ? "For example: Good advice. Rest, fluids, and come back if the fever lasts beyond 3 days." : "What you'd change, in plain words for the patient."}
          className="w-full rounded-2xl border border-line bg-surface px-3.5 py-3 text-[15px] leading-6 focus:border-[#136F58] focus:ring-4 focus:ring-[#136F58]/15 focus:outline-none" />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="flex items-center gap-1.5 text-[14px] font-semibold"><Icon name="pill" size={16} strokeWidth={2} className="text-[#136F58]" /> Prescription <span className="font-normal text-muted">(optional, one medicine per line)</span></span>
        <textarea name="prescription" value={rx} onChange={(e) => setRx(e.target.value)} rows={4} maxLength={3000} spellCheck={false} autoCapitalize="none" autoCorrect="off"
          placeholder={"Amoxicillin 500mg po tds 5/7\nParacetamol 1g qds prn 3/7"}
          className="w-full rounded-2xl border border-line bg-surface px-3.5 py-3 font-mono text-[14.5px] leading-6 focus:border-[#136F58] focus:ring-4 focus:ring-[#136F58]/15 focus:outline-none" />
        <span className="flex flex-wrap gap-1 text-[12px] text-subtle">{SHORT.map((s) => <code key={s} className="rounded-md bg-surface-2 px-1.5 py-0.5">{s}</code>)}</span>
      </label>

      {lines.length > 0 && (
        <section aria-live="polite" className="rounded-2xl border border-[#136F58]/25 bg-[#136F58]/[.06] p-3.5">
          <h3 className="text-[13px] font-bold tracking-wide text-[#136F58] uppercase">What the patient will read</h3>
          <ol className="mt-2 flex flex-col gap-2">
            {lines.map((l, i) => (
              <li key={i} className="text-[14.5px] leading-snug">
                <span className="font-semibold">{l.plain}</span>
                {l.check.map((c) => <span key={c} className="mt-0.5 flex items-start gap-1 text-[12.5px] text-[#8a5a00]"><Icon name="warning" size={13} strokeWidth={2} className="mt-0.5 shrink-0" />{c}</span>)}
              </li>
            ))}
          </ol>
        </section>
      )}

      <SubmitButton pendingText="Sending…" className="min-h-[52px] w-full rounded-full bg-[#136F58] px-6 text-[16px] font-bold text-white">{label}</SubmitButton>
      <p className="text-center text-[12.5px] text-subtle">The patient sees {doctor} and your MDCN number. We email you a copy.</p>
    </form>
  );
}
