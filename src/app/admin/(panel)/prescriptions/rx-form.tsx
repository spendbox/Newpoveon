"use client";
import { useMemo, useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { parseRx } from "@/lib/doctors/rx";
import { createAdminRxAction } from "../../actions";
import { aBtn, aInput } from "../../ui";

const area = `${aInput} min-h-[96px] py-2.5 leading-relaxed`;

/** Write a prescription for any patient: their details, the prescribing doctor, and the medicines (read back in plain English as you type). */
export function RxForm({ doctors }: { doctors: { id: string; label: string; ok: boolean }[] }) {
  const [meds, setMeds] = useState("");
  const lines = useMemo(() => parseRx(meds), [meds]);
  const usable = doctors.filter((d) => d.ok);
  return (
    <form action={createAdminRxAction} className="grid gap-4">
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Patient</legend>
        <input name="patient_name" required minLength={2} maxLength={120} placeholder="Full name" className={aInput} />
        <div className="grid grid-cols-3 gap-2">
          <input name="patient_age" maxLength={30} placeholder="Age" className={aInput} />
          <select name="patient_sex" className={aInput} defaultValue=""><option value="">Sex</option><option>Female</option><option>Male</option></select>
          <input name="patient_weight" maxLength={20} placeholder="Weight" className={aInput} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input name="patient_phone" inputMode="tel" maxLength={30} placeholder="Phone (optional)" className={aInput} />
          <input name="patient_email" type="email" maxLength={120} placeholder="Email (optional)" className={aInput} />
        </div>
        <input name="patient_address" maxLength={200} placeholder="Address (optional)" className={aInput} />
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Prescription</legend>
        <input name="diagnosis" maxLength={1000} placeholder="Reason or diagnosis (optional)" className={aInput} />
        <label className="grid gap-1">
          <span className="text-[13px] text-muted">Medicines, one per line, as you&apos;d write them (e.g. <span className="font-mono">Amoxicillin 500mg po tds x 5/7</span>)</span>
          <textarea name="medicines" required value={meds} onChange={(e) => setMeds(e.target.value)} maxLength={3000} rows={4} className={`${area} font-mono`} />
        </label>
        {lines.length > 0 && (
          <ol className="grid gap-1.5 rounded-xl bg-surface-2 p-3 text-sm">
            {lines.map((l, i) => (
              <li key={i}>
                <b>{i + 1}. {l.plain}</b>
                {l.check.map((c) => <span key={c} className="mt-0.5 flex items-start gap-1 text-[12.5px] text-[#8a5a00]"><Icon name="warning" size={13} strokeWidth={2} className="mt-0.5 shrink-0" />{c}</span>)}
              </li>
            ))}
          </ol>
        )}
        <textarea name="advice" maxLength={2000} rows={2} placeholder="Advice for the patient (optional)" className={area} />
        <input name="follow_up" maxLength={300} placeholder="Follow-up, e.g. Review in 1 week (optional)" className={aInput} />
      </fieldset>

      <label className="grid gap-1">
        <span className="text-sm font-semibold">Prescribing doctor</span>
        <select name="doctor_id" required className={aInput} defaultValue="">
          <option value="" disabled>Choose the doctor who decided on this</option>
          {doctors.map((d) => <option key={d.id} value={d.id} disabled={!d.ok}>{d.label}{d.ok ? "" : " (add MDCN number first)"}</option>)}
        </select>
        {!usable.length && <span className="text-[13px] text-act-text">No doctor with an MDCN number yet. Add one on the Doctor reviews page.</span>}
      </label>
      <p className="text-[13px] text-muted">Only write a prescription a licensed doctor has decided on. Their name and MDCN number go on the PDF, with space for their signature and stamp.</p>
      <SubmitButton className={aBtn}>Save and download PDF</SubmitButton>
    </form>
  );
}
