export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { QrCode } from "@/components/qr-code";
import { LoginForm } from "@/app/login/login-form";
import { cardUrl, earningsOf, ensureSlug } from "@/lib/doctors/card";
import { doctorFor, patientsOf, type PatientRow } from "@/lib/doctors/server";
import { AREA_LABEL } from "@/lib/families/summary";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { cancelInviteAction } from "./actions";
import { naira, Stat } from "./ui";

export const metadata: Metadata = { title: "Doctors", robots: { index: false, follow: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });
const tone = { act: "bg-act-bg text-act-text", check: "bg-sun-soft text-[#8A5A00]", good: "bg-good-bg text-good-text" } as const;

function PatientCard({ p }: { p: PatientRow }) {
  const flags = p.areas.filter((a) => a.status !== "good");
  return (
    <Link href={`/doctors/patients/${p.id}`} className={`flex items-center gap-3 rounded-[var(--radius-lg)] border bg-surface p-4 hover:shadow-[var(--shadow-md)] ${p.urgent ? "border-act-text" : "border-line"}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold ${p.urgent ? "bg-act-bg text-act-text" : "bg-primary-soft text-primary"}`}>{p.name.slice(0, 1).toUpperCase()}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2"><b className="truncate">{p.name}</b>{p.urgent && <span className="rounded-full bg-act-bg px-2 py-0.5 text-[11px] font-bold text-act-text">URGENT</span>}{p.unread > 0 && !p.urgent && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">{p.unread} new</span>}</span>
        <span className="mt-1 flex flex-wrap gap-1">
          {flags.length ? flags.slice(0, 3).map((a) => <span key={a.area} className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${tone[a.status]}`}>{AREA_LABEL[a.area]}</span>)
            : p.areas.length ? <span className="text-[12.5px] text-good-text">All looking good</span>
            : <span className="text-[12.5px] text-muted">{p.share_health ? "Health check not done yet" : "Health check not shared"}</span>}
        </span>
      </span>
      <span className="shrink-0 text-[12px] text-muted">{p.lastAt ? when.format(new Date(p.lastAt)) : ""}</span>
      <Icon name="arrowRight" size={16} strokeWidth={2} />
    </Link>
  );
}

export default async function DoctorsPage() {
  if (!supabaseConfigured()) return <p>Not connected yet.</p>;
  const user = await currentUser().catch(() => null);
  if (!user) {
    return (
      <section className="mx-auto mt-6 max-w-md rounded-[var(--radius-xl)] border border-line bg-surface p-6">
        <h1 className="text-2xl font-bold">Doctors&apos; log in</h1>
        <p className="mt-1 mb-4 text-[15px] text-muted">Use the email we added you with. We&apos;ll send you a code.</p>
        <LoginForm next="/doctors" />
      </section>
    );
  }
  const doctor = await doctorFor(user.id);
  if (!doctor) {
    return (
      <section className="mx-auto mt-6 max-w-md rounded-[var(--radius-xl)] bg-surface-2 p-6">
        <h1 className="text-xl font-bold">This isn&apos;t a doctor account</h1>
        <p className="mt-2 text-[15px] text-muted">You&apos;re signed in as {user.email}. Only doctors added by our team can use this page. If you should have access, contact us.</p>
        <Link href="/account" className="mt-3 inline-block font-semibold text-primary underline">Go to my account</Link>
      </section>
    );
  }
  const [patients, earn, slug] = await Promise.all([patientsOf(doctor.user_id).catch(() => []), earningsOf(doctor.user_id).catch(() => null), ensureSlug(doctor).catch(() => null)]);
  const active = patients.filter((p) => p.status === "active");
  const invited = patients.filter((p) => p.status === "invited");
  const needs = active.filter((p) => p.urgent || p.unread > 0);
  const flagged = active.filter((p) => p.areas.some((a) => a.status !== "good") && !needs.includes(p));
  const rest = active.filter((p) => !needs.includes(p) && !flagged.includes(p));
  const unread = active.reduce((n, p) => n + p.unread, 0);
  const url = slug ? cardUrl(slug) : null;
  const setUp = !doctor.specialty || !doctor.consult_fee;
  return (
    <>
      <p className="text-[14px] font-semibold text-primary">Welcome back</p>
      <h1 className="text-[30px] leading-tight font-bold">Dr {doctor.name}</h1>

      {setUp && (
        <Link href="/doctors/profile" className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] bg-sun-soft p-4 text-[#6b4700]">
          <Icon name="edit" size={20} strokeWidth={2} />
          <span className="min-w-0 flex-1"><b className="block">Finish your profile</b><span className="text-[13.5px]">Add your speciality and your consultation fee so your card looks complete.</span></span>
          <Icon name="arrowRight" size={16} strokeWidth={2} />
        </Link>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Patients" value={active.length} sub={invited.length ? `${invited.length} invited` : "in your network"} />
        <Stat label="Need you" value={needs.length} tone={needs.some((p) => p.urgent) ? "alert" : needs.length ? "warm" : "plain"} sub={needs.some((p) => p.urgent) ? "Urgent messages" : needs.length ? "Waiting for a reply" : "All caught up"} />
        <Stat label="Unread" value={unread} sub={unread === 1 ? "message" : "messages"} />
        <Stat label="You are owed" value={earn ? naira(earn.owed) : "₦0"} tone="good" sub={earn ? `${earn.count} paid ${earn.count === 1 ? "consultation" : "consultations"}` : "No payments yet"} />
      </div>

      {active.length === 0 && url && (
        <section className="mt-5 flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-6 text-center sm:flex-row sm:text-left">
          <QrCode text={url} label="Your QR code" className="h-40 w-40 shrink-0 rounded-[var(--radius-md)] border border-line" />
          <div>
            <h2 className="text-xl font-bold">Your first patient is one scan away</h2>
            <p className="mt-1 text-[15px] text-muted">Show this to a patient. They scan it, add you to their network and can message you straight away.</p>
            <Link href="/doctors/card" className="mt-3 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 text-[15px] font-semibold text-white">Open my card</Link>
          </div>
        </section>
      )}

      {needs.length > 0 && (
        <section className="mt-6" aria-labelledby="needs">
          <h2 id="needs" className="mb-2 text-lg font-semibold">Needs you now</h2>
          <ul className="flex flex-col gap-2">{needs.map((p) => <li key={p.id}><PatientCard p={p} /></li>)}</ul>
        </section>
      )}
      {flagged.length > 0 && (
        <section className="mt-6" aria-labelledby="flag">
          <h2 id="flag" className="mb-1 text-lg font-semibold">Health check flags</h2>
          <p className="mb-2 text-[13.5px] text-muted">Patients who shared a health check with something worth a look.</p>
          <ul className="flex flex-col gap-2">{flagged.map((p) => <li key={p.id}><PatientCard p={p} /></li>)}</ul>
        </section>
      )}
      {rest.length > 0 && (
        <section className="mt-6" aria-labelledby="all">
          <h2 id="all" className="mb-2 text-lg font-semibold">{needs.length || flagged.length ? "Everyone else" : "Your patients"}</h2>
          <ul className="flex flex-col gap-2">{rest.map((p) => <li key={p.id}><PatientCard p={p} /></li>)}</ul>
        </section>
      )}

      {invited.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold">Invited, not joined yet</h2>
          <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
            {invited.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1 text-[14px]"><b className="block truncate">{p.label ? `${p.label} · ` : ""}{p.email}</b><span className="text-muted">Sent {when.format(new Date(p.invited_at))}</span></span>
                <form action={cancelInviteAction}><input type="hidden" name="link" value={p.id} /><SubmitButton className="min-h-[40px] rounded-full border border-line-strong px-4 text-[14px] font-semibold">Cancel</SubmitButton></form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
