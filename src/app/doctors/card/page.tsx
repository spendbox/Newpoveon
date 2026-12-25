export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QrActions } from "@/components/qr-actions";
import { QrCode } from "@/components/qr-code";
import { cardUrl, ensureSlug } from "@/lib/doctors/card";
import { doctorFor } from "@/lib/doctors/server";
import { currentUser } from "@/lib/supabase/server";
import { InvitePatientForm } from "../invite-form";

export const metadata: Metadata = { title: "My card", robots: { index: false, follow: false } };

export default async function CardPage() {
  const user = await currentUser().catch(() => null);
  const doctor = user ? await doctorFor(user.id) : null;
  if (!doctor) redirect("/doctors");
  const slug = await ensureSlug(doctor).catch(() => null);
  if (!slug) return <p className="rounded-[var(--radius-lg)] bg-act-bg p-4 font-semibold text-act-text">We couldn&apos;t make your card yet. Please tell the Poveon team.</p>;
  const url = cardUrl(slug);
  return (
    <>
      <h1 className="text-[26.5px] leading-tight font-bold">My card</h1>
      <p className="mt-1 text-[14px] text-muted">Your virtual business card. Patients scan it and add you to their network. No typing, no invitations to chase.</p>

      <section className="mt-5 overflow-hidden rounded-[var(--radius-xl)] bg-night p-6 text-white">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="rounded-[var(--radius-lg)] bg-white p-3"><QrCode id="doctor-qr" text={url} label={`QR code for Dr ${doctor.name}'s card`} className="h-52 w-52" /></div>
          <div className="text-center sm:text-left">
            <p className="text-[12.5px] font-semibold tracking-wide text-white/70 uppercase">Scan to add your doctor</p>
            <p className="font-display text-[24.5px] leading-tight font-bold">Dr {doctor.name}</p>
            {doctor.specialty && <p className="text-[14px] text-white/85">{doctor.specialty}</p>}
            <p className="mt-2 text-[12.5px] break-all text-white/70">{url}</p>
          </div>
        </div>
      </section>

      <div className="mt-4"><QrActions url={url} svgId="doctor-qr" fileName={`dr-${slug}-qr.png`} shareText={`Add Dr ${doctor.name} to your health network on Poveon:`} /></div>
      <p className="mt-3 text-[13px] text-muted">Print the QR picture and put it on your desk, or on your phone&apos;s lock screen. <Link href={`/dr/${slug}`} target="_blank" className="font-semibold text-primary underline">See what patients see</Link></p>

      <section className="mt-6 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold">Or invite someone by email</h2>
        <p className="mt-1 mb-3 text-[13px] text-muted">For a patient who isn&apos;t with you. They get a link, confirm their email, and agree. It&apos;s free for them.</p>
        <InvitePatientForm doctor={doctor.name} />
      </section>
    </>
  );
}
