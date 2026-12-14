export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { LoginForm } from "@/app/login/login-form";
import { doctorFor, patientsOf } from "@/lib/doctors/server";
import { AREA_LABEL } from "@/lib/families/summary";
import { currentUser, supabaseConfigured } from "@/lib/supabase/server";
import { cancelInviteAction } from "./actions";
import { InvitePatientForm } from "./invite-form";

export const metadata: Metadata = { title: "Doctors", robots: { index: false, follow: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });
const tone = { act: "bg-act-bg text-act-text", check: "bg-sun-soft text-[#8A5A00]", good: "bg-good-bg text-good-text" } as const;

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
  const patients = await patientsOf(doctor.user_id).catch(() => []);
  const active = patients.filter((p) => p.status === "active");
  const invited = patients.filter((p) => p.status === "invited");
  return (
    <>
      <h1 className="text-[28px] leading-tight font-bold">Dr {doctor.name}</h1>
      <p className="mt-1 text-[15px] text-muted">{active.length} {active.length === 1 ? "patient" : "patients"}{active.some((p) => p.unread) ? ` · ${active.reduce((n, p) => n + p.unread, 0)} unread` : ""}</p>

      <section className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold">Invite a patient</h2>
        <p className="mt-1 mb-3 text-[14px] text-muted">They get a link, confirm their email, and agree. It&apos;s free for them. They choose whether to share their health check with you.</p>
        <InvitePatientForm doctor={doctor.name} />
      </section>

      <section className="mt-5" aria-labelledby="pts">
        <h2 id="pts" className="mb-2 text-lg font-semibold">Your patients</h2>
        {active.length === 0 ? <p className="rounded-[var(--radius-lg)] bg-surface p-5 text-[15px] text-muted">No patients yet. Invite your first one above.</p> : (
          <ul className="flex flex-col gap-2">
            {active.map((p) => (
              <li key={p.id}>
                <Link href={`/doctors/patients/${p.id}`} className={`flex items-center gap-3 rounded-[var(--radius-lg)] border bg-surface p-4 hover:shadow-[var(--shadow-md)] ${p.urgent ? "border-act-text" : "border-line"}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">{p.name.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2"><b className="truncate">{p.name}</b>{p.urgent && <span className="rounded-full bg-act-bg px-2 py-0.5 text-[11px] font-bold text-act-text">URGENT</span>}{p.unread > 0 && !p.urgent && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">{p.unread} new</span>}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {p.areas.length ? p.areas.filter((a) => a.status !== "good").slice(0, 3).map((a) => <span key={a.area} className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${tone[a.status]}`}>{AREA_LABEL[a.area]}</span>) : <span className="text-[12.5px] text-muted">{p.share_health ? "Health check not done yet" : "Health check not shared"}</span>}
                      {p.areas.length > 0 && p.areas.every((a) => a.status === "good") && <span className="text-[12.5px] text-good-text">All looking good</span>}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] text-muted">{p.lastAt ? when.format(new Date(p.lastAt)) : ""}</span>
                  <Icon name="arrowRight" size={16} strokeWidth={2} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {invited.length > 0 && (
        <section className="mt-5">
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
