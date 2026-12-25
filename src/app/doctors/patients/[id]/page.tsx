export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/buttons";
import { doctorFor, doctorLink, markRead, messagesOf, sharedHealth } from "@/lib/doctors/server";
import { KIND_LABEL } from "@/lib/doctors/util";
import { currentUser } from "@/lib/supabase/server";
import { writeAction } from "../../actions";
import { supabaseAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Patient", robots: { index: false, follow: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const tone = { act: "bg-act-bg text-act-text", check: "bg-sun-soft text-[#8A5A00]", good: "bg-good-bg text-good-text" } as const;
const word = { act: "Needs action", check: "Worth a look", good: "Looking good" } as const;
const area = "min-h-[110px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface p-3 text-[15px] outline-none focus:border-primary";

export default async function PatientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const err = (await searchParams).err;
  const user = await currentUser().catch(() => null);
  const doctor = user ? await doctorFor(user.id) : null;
  if (!user || !doctor) redirect("/doctors");
  const link = await doctorLink(doctor.user_id, id);
  if (!link || link.status !== "active") notFound();
  await markRead(link.id, true);
  const [msgs, health, prof] = await Promise.all([
    messagesOf(link.id),
    sharedHealth(link),
    link.patient_id ? supabaseAdmin().from("profiles").select("full_name").eq("id", link.patient_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const name = link.label || (prof.data?.full_name as string | undefined) || link.email.split("@")[0];
  const lastAssessment = [...msgs].reverse().find((m) => m.kind === "note" && m.assessment);
  const cards = health?.results.cards ?? [];

  return (
    <div className="max-w-3xl">
      <Link href="/doctors" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> All patients</Link>
      <h1 className="text-[26.5px] leading-tight font-bold">{name}</h1>
      <p className="text-[13px] text-muted">{link.email}</p>
      {typeof err === "string" && <p role="alert" className="mt-3 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 text-[13px] font-semibold text-act-text">{err}</p>}

      {lastAssessment && <p className="mt-4 rounded-[var(--radius-md)] bg-primary-soft px-4 py-3 text-[14px]"><b>Current assessment:</b> {lastAssessment.assessment}</p>}

      <section className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="hc">
        <h2 id="hc" className="text-lg font-semibold">Health check</h2>
        {!link.share_health ? (
          <p className="mt-1 text-[14px] text-muted">{name} hasn&apos;t shared their health check with you. You can ask them to.</p>
        ) : !cards.length ? (
          <p className="mt-1 text-[14px] text-muted">{name} is sharing, but hasn&apos;t done a health check yet.</p>
        ) : (
          <>
            <p className="mt-1 text-[12.5px] text-muted">Shared by {name}, done {new Date(health!.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}. A screening, not a diagnosis.</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {cards.map((c) => (
                <li key={c.id} className="rounded-[var(--radius-md)] border border-line p-3">
                  <p className="flex items-center justify-between gap-2"><b>{c.topic}</b><span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${tone[c.status]}`}>{word[c.status]}</span></p>
                  <p className="mt-1 text-[13px] font-semibold">{c.value}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">{c.summary}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        {(!link.share_health || !cards.length) && (
          <form action={writeAction} className="mt-3"><input type="hidden" name="link" value={link.id} /><input type="hidden" name="kind" value="request" /><input type="hidden" name="body" value={`Dr ${doctor.name} would like you to do your health check and share it, so they can look after you better.`} />
            <SubmitButton className="min-h-[44px] rounded-full border border-line-strong px-5 text-[13px] font-semibold">Ask {name} to do and share it</SubmitButton></form>
        )}
      </section>

      <section className="mt-5" aria-labelledby="conv">
        <h2 id="conv" className="mb-2 text-lg font-semibold">Conversation</h2>
        {!msgs.length ? <p className="rounded-[var(--radius-lg)] bg-surface p-4 text-[14px] text-muted">Nothing yet. {name} can type complaints and questions here.</p> : (
          <ul className="flex flex-col gap-2">
            {msgs.map((m) => (
              <li key={m.id} className={`max-w-[92%] rounded-[var(--radius-lg)] p-3.5 ${m.from_doctor ? "self-end bg-primary-soft" : m.urgent ? "border border-act-text bg-act-bg" : "border border-line bg-surface"}`}>
                <p className="text-[12px] font-semibold text-muted">{m.from_doctor ? "You" : name} · {KIND_LABEL[m.kind] ?? m.kind}{m.urgent ? " · URGENT" : ""} · {when.format(new Date(m.created_at))}</p>
                {m.assessment && <p className="mt-1 text-[13px]"><b>Assessment:</b> {m.assessment}</p>}
                <p className="mt-1 text-[14px] whitespace-pre-wrap">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={writeAction} className="mt-5 flex flex-col gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
        <input type="hidden" name="link" value={link.id} />
        <h2 className="text-lg font-semibold">Write to {name}</h2>
        <label className="text-[13px] font-semibold">What you think may be going on <span className="font-normal text-subtle">(optional: update it any time)</span>
          <input name="assessment" maxLength={300} defaultValue={lastAssessment?.assessment ?? ""} placeholder="e.g. Likely tension headache; check blood pressure" className="mt-1 min-h-[48px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] font-normal" />
        </label>
        <label className="text-[13px] font-semibold">Your note and advice
          <textarea name="body" required maxLength={2000} placeholder="What should they do next?" className={`${area} mt-1 font-normal`} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button name="kind" value="note" className="min-h-[50px] rounded-full bg-ink px-6 text-[15px] font-semibold text-white">Send note with assessment</button>
          <button name="kind" value="nudge" formNoValidate={false} className="min-h-[50px] rounded-full border border-line-strong px-6 text-[15px] font-semibold">Send as a nudge</button>
        </div>
        <p className="text-[12px] text-subtle">{name} is emailed. This is guidance from a distance, not an examination. For an emergency they should call 112.</p>
      </form>
    </div>
  );
}
