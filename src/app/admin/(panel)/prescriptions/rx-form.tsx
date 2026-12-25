"use client";
import { useMemo, useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { parseRx } from "@/lib/doctors/rx";
import { createAdminRxAction } from "../../actions";
import { aBtn, aInput } from "../../ui";
import { RxPaper } from "./rx-paper";

const area = `${aInput} min-h-[96px] py-2.5 leading-relaxed`;
type Doc = { id: string; label: string; name: string; mdcn: string; ok: boolean; signature: string | null };

/** Write a prescription for any patient: their details, the prescribing doctor, and the medicines, with a live preview of the paper. */
export function RxForm({ doctors }: { doctors: Doc[] }) {
  const [v, setV] = useState<Record<string, string>>({});
  const lines = useMemo(() => parseRx(v.medicines ?? ""), [v.medicines]);
  const usable = doctors.filter((d) => d.ok);
  const doc = doctors.find((d) => d.id === v.doctor_id);
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.patient_email ?? "");
  return (
    <form
      action={createAdminRxAction}
      className="grid gap-4"
      onChange={(e) => setV(Object.fromEntries(Array.from(new FormData(e.currentTarget), ([k, x]) => [k, String(x)])))}
    >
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
          <input name="patient_email" type="email" maxLength={120} placeholder="Email (to send it)" className={aInput} />
        </div>
        <input name="patient_address" maxLength={200} placeholder="Address (optional)" className={aInput} />
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Prescription</legend>
        <input name="diagnosis" maxLength={1000} placeholder="Reason or diagnosis (optional)" className={aInput} />
        <label className="grid gap-1">
          <span className="text-[12.5px] text-muted">Medicines, one per line, as you&apos;d write them (e.g. <span className="font-mono">Amoxicillin 500mg po tds x 5/7</span>)</span>
          <textarea name="medicines" required maxLength={3000} rows={4} className={`${area} font-mono`} />
        </label>
        {lines.some((l) => l.check.length) && (
          <ul className="grid gap-1 rounded-xl bg-[#fff7e6] p-3 text-[12px] text-[#8a5a00]">
            {lines.flatMap((l, i) => l.check.map((c) => <li key={`${i}${c}`} className="flex items-start gap-1"><Icon name="warning" size={13} strokeWidth={2} className="mt-0.5 shrink-0" /><span><b>{i + 1}.</b> {c}</span></li>))}
          </ul>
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
        {!usable.length && <span className="text-[12.5px] text-act-text">No doctor with an MDCN number yet. Add one on the Doctor reviews page.</span>}
      </label>

      <div className="grid gap-2">
        <span className="text-sm font-semibold">Preview</span>
        <RxPaper
          patient={{ name: v.patient_name, age: v.patient_age, sex: v.patient_sex, weight: v.patient_weight, phone: v.patient_phone, address: v.patient_address }}
          diagnosis={v.diagnosis} rx={lines} advice={v.advice} followUp={v.follow_up}
          doctor={doc ? { name: doc.name, mdcn: doc.mdcn, signature: doc.signature } : null}
        />
      </div>

      <label className={`flex items-start gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm ${hasEmail ? "" : "opacity-60"}`}>
        <input type="checkbox" name="email_now" value="1" defaultChecked disabled={!hasEmail} className="mt-0.5 size-4 accent-[var(--color-brand)]" />
        <span><b>Email the PDF to the patient</b><span className="block text-[12.5px] text-muted">{hasEmail ? `Sends to ${v.patient_email}` : "Add their email above to send it."}</span></span>
      </label>
      <p className="text-[12.5px] text-muted">Only write a prescription a licensed doctor has decided on. Their name, MDCN number and signature go on the PDF.</p>
      <SubmitButton className={aBtn}>{hasEmail ? "Save, download and email" : "Save and download PDF"}</SubmitButton>
    </form>
  );
}
