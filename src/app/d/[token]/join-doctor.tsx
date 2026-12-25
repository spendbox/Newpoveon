"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/lib/router";
import { AgreementPanel } from "@/components/agreement-panel";
import { DOCTOR_AGREE_LABEL } from "@/lib/doctors/util";
import { joinDoctorAction } from "./actions";

export function JoinDoctor({ token, doctor, fee }: { token: string; doctor: string; fee: number | null }) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function join() {
    setError(null);
    start(async () => {
      const r = await joinDoctorAction(token, agreed);
      if (r.error) setError(r.error);
      else router.push(`/account/doctors/${r.linkId}`);
    });
  }
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Before you join, in plain words</h2>
      <AgreementPanel />
      {fee ? <p className="text-[13px] text-muted">Dr {doctor}&apos;s consultation fee is ₦{fee.toLocaleString("en-NG")}. You are never charged without being asked first.</p> : null}
      <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
        <span>{DOCTOR_AGREE_LABEL(`Dr ${doctor}`)}</span>
      </label>
      {error && <p role="alert" className="text-[13px] font-semibold text-act-text">{error}</p>}
      <button disabled={!agreed || pending} onClick={join} className="flex min-h-[54px] items-center justify-center rounded-full bg-ink px-6 text-[15.5px] font-semibold text-white disabled:opacity-50">{pending ? "Joining…" : `Join Dr ${doctor}`}</button>
    </div>
  );
}
