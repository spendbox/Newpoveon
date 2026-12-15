export const dynamic = "force-dynamic";
import { SubmitButton } from "@/components/buttons";
import { owedByDoctor } from "@/lib/doctors/card";
import { emailOfUser, listDoctors } from "@/lib/doctors/server";
import { addDoctorAction, testEmailAction, doctorFeeAction, doctorPaidOutAction, doctorPercentAction, doctorStatusAction } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1 } from "../../ui";

/** Doctors are added here by hand. They log in at /doctors with the email you enter. */
export default async function DoctorsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const docs = await listDoctors().catch(() => []);
  const [emails, owed] = await Promise.all([Promise.all(docs.map((d) => emailOfUser(d.user_id))), owedByDoctor().catch(() => ({} as Record<string, number>))]);
  return (
    <>
      <H1 sub="Add a doctor by hand. They get an email and log in at /doctors, then invite their own patients.">Doctors</H1>
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {sp.added === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Doctor added. We emailed them how to log in.</p>}
      <Card className="mb-5">
        <h2 className="mb-1 text-base font-semibold">Test that emails arrive</h2>
        <p className="mb-3 text-sm text-muted">Login codes and invitations are sent by email. If someone says no code came, send a test here and read what it says.</p>
        {typeof sp.mail === "string" && <p className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-sm font-semibold">{sp.mail}</p>}
        <form action={testEmailAction} className="flex gap-2"><input name="to" type="email" required placeholder="Email to test" className={aInput} /><SubmitButton className={aBtn}>Send test</SubmitButton></form>
      </Card>
      <Card className="mb-5">
        <h2 className="mb-3 text-base font-semibold">Add a doctor</h2>
        <form action={addDoctorAction} className="grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="Full name" className={aInput} />
          <input name="email" type="email" required placeholder="Email (they log in with this)" className={aInput} />
          <input name="licence" placeholder="Medical licence number" className={aInput} />
          <input name="fee" inputMode="numeric" placeholder="Consultation fee in ₦ (optional)" className={aInput} />
          <SubmitButton className={`${aBtn} sm:col-span-2`}>Add doctor</SubmitButton>
        </form>
      </Card>
      <Card>
        <h2 className="mb-3 text-base font-semibold">{docs.length} {docs.length === 1 ? "doctor" : "doctors"}</h2>
        <ul className="divide-y divide-line">
          {docs.map((d, i) => (
            <li key={d.user_id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1"><b className="block truncate">{d.name}</b><span className="block truncate text-sm text-muted">{emails[i]} · Licence {d.licence_no || "not entered"}</span></span>
              <form action={doctorPercentAction} className="flex items-center gap-1"><input type="hidden" name="id" value={d.user_id} /><input name="percent" defaultValue={d.fee_percent} inputMode="numeric" aria-label="Poveon's percent" className={`${aInput} !w-16`} /><span className="text-sm text-muted">%</span><SubmitButton className={aBtnQuiet}>Save %</SubmitButton></form>
              {(owed[d.user_id] ?? 0) > 0 && <form action={doctorPaidOutAction} className="flex items-center gap-2"><input type="hidden" name="id" value={d.user_id} /><span className="text-sm font-semibold">Owed ₦{owed[d.user_id].toLocaleString("en-NG")}</span><SubmitButton className={aBtnQuiet}>Mark paid out</SubmitButton></form>}
              <Badge tone={d.status === "active" ? "good" : "warn"}>{d.status === "active" ? "Active" : "Paused"}</Badge>
              <form action={doctorFeeAction} className="flex gap-1"><input type="hidden" name="id" value={d.user_id} /><input name="fee" defaultValue={d.consult_fee ?? ""} inputMode="numeric" placeholder="Fee ₦" className={`${aInput} !w-24`} /><SubmitButton className={aBtnQuiet}>Save fee</SubmitButton></form>
              <form action={doctorStatusAction}><input type="hidden" name="id" value={d.user_id} /><input type="hidden" name="status" value={d.status === "active" ? "paused" : "active"} /><SubmitButton className={aBtnQuiet}>{d.status === "active" ? "Pause" : "Activate"}</SubmitButton></form>
            </li>
          ))}
          {!docs.length && <li className="py-3 text-sm text-muted">No doctors yet.</li>}
        </ul>
      </Card>
    </>
  );
}
