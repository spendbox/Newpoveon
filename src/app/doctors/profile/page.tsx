export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/buttons";
import { doctorFor } from "@/lib/doctors/server";
import { currentUser } from "@/lib/supabase/server";
import { saveProfileAction } from "../actions";

export const metadata: Metadata = { title: "My profile", robots: { index: false, follow: false } };
const input = "min-h-[50px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-4 text-[15px] outline-none focus:border-primary";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const user = await currentUser().catch(() => null);
  const d = user ? await doctorFor(user.id) : null;
  if (!d) redirect("/doctors");
  return (
    <>
      <h1 className="text-[26.5px] leading-tight font-bold">My profile</h1>
      <p className="mt-1 text-[14px] text-muted">This is what patients see on your card. You set your own fee.</p>
      {sp.saved === "1" && <p className="mt-3 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 font-semibold text-good-text">Saved. Your card is updated.</p>}
      {typeof sp.err === "string" && <p role="alert" className="mt-3 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}
      <form action={saveProfileAction} className="mt-5 flex flex-col gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <p className="text-[13px] text-muted">Name and licence number are set by our team: <b className="text-ink">Dr {d.name}</b>{d.licence_no ? ` · Licence ${d.licence_no}` : ""}</p>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Speciality<input name="specialty" defaultValue={d.specialty ?? ""} maxLength={60} placeholder="For example: Family medicine" className={`${input} font-normal`} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Clinic or hospital<input name="clinic" defaultValue={d.clinic ?? ""} maxLength={80} placeholder="For example: Lekki Care Clinic, Lagos" className={`${input} font-normal`} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">A few words about you<textarea name="bio" defaultValue={d.bio ?? ""} maxLength={400} placeholder="Who you look after and how you work." className={`${input} min-h-[96px] py-3 font-normal`} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Your consultation fee (₦)
          <input name="fee" inputMode="numeric" defaultValue={d.consult_fee ?? ""} placeholder="For example: 15000" className={`${input} font-normal`} />
          <span className="text-[12.5px] font-normal text-muted">Patients pay this to book a consultation with you. Joining and messaging are free. Poveon keeps {d.fee_percent}% of each paid consultation to run the service; the rest is paid out to you. Leave empty to offer no paid consultations.</span>
        </label>
        <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" name="accepting" defaultChecked={d.accepting} className="h-5 w-5" />I&apos;m taking new patients</label>
        <SubmitButton className="flex min-h-[52px] items-center justify-center rounded-full bg-ink px-6 text-[15px] font-semibold text-white">Save</SubmitButton>
      </form>
    </>
  );
}
