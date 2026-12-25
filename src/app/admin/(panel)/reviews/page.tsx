export const dynamic = "force-dynamic";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { adminCases, caseRef, doctorCounts, drName, listReviewDoctors, mdcnText, sweepReviews, type AdminCase } from "@/lib/doctors/reviews";
import { addReviewDoctorAction, reassignReviewAction, reviewDoctorActiveAction } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1, Tabs } from "../../ui";
import { SignaturePad } from "./signature-pad";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const took = (m: number | null) => (m == null ? "" : m < 60 ? `${m} min` : m < 60 * 48 ? `${Math.round(m / 6) / 10} h` : `${Math.round(m / 1440)} days`);

function status(c: AdminCase): { label: string; tone: "neutral" | "good" | "warn" | "bad" } {
  if (c.status === "reviewed") return c.agree ? { label: "Agreed", tone: "good" } : { label: "Changed plan", tone: "warn" };
  if (c.status === "opened") return { label: "Opened", tone: "neutral" };
  if (c.status === "sent") return { label: "Sent", tone: "neutral" };
  return { label: "No doctor yet", tone: "bad" };
}

/** Doctors who review Pove's calls (no login: they get a private link by email), and every case. */
export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await sweepReviews().catch(() => 0); // move any case nobody opened in time
  const [docs, cases, counts] = await Promise.all([listReviewDoctors(), adminCases(100), doctorCounts().catch(() => ({} as Awaited<ReturnType<typeof doctorCounts>>))]);
  const show = sp.show === "open" ? "open" : sp.show === "done" ? "done" : "all";
  const list = cases.filter((c) => show === "all" || (show === "done" ? c.status === "reviewed" : c.status !== "reviewed"));
  const open = cases.filter((c) => c.status !== "reviewed").length;
  return (
    <>
      <H1 sub="Every finished Pove call goes to the next doctor in turn. They get a private link by email (no login, no patient name). A case not opened within 3 hours (1 hour if urgent) moves to the next doctor.">Doctor reviews</H1>
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {sp.signed === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Signature saved. It now shows here and on that doctor&rsquo;s prescriptions.</p>}
      {sp.added === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Doctor added. We emailed them to say what to expect.</p>}

      <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <h2 className="mb-3 text-base font-semibold">Add a doctor</h2>
          <form action={addReviewDoctorAction} className="grid gap-3">
            <input name="name" required placeholder="Full name" className={aInput} />
            <input name="email" type="email" required placeholder="Email (cases are sent here)" className={aInput} />
            <input name="mdcn" placeholder="MDCN licence number" className={aInput} />
            <SubmitButton className={aBtn}>Add doctor</SubmitButton>
          </form>
        </Card>
        <Card>
          <h2 className="mb-1 text-base font-semibold">{docs.length} {docs.length === 1 ? "doctor" : "doctors"}</h2>
          <p className="mb-2 text-sm text-muted">Reviews this month are what you pay each doctor for.</p>
          <ul className="divide-y divide-line">
            {docs.map((d) => {
              const n = counts[d.id];
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1"><b className="block truncate">{drName(d.name)}</b><span className="block truncate text-sm text-muted">{d.email} · {d.mdcn ? mdcnText(d.mdcn) : "MDCN not entered"}</span></span>
                  <span className="text-right text-sm"><b className="block">{n?.month ?? 0} this month</b><span className="text-muted">{n?.all ?? 0} in all{n?.avgMin != null ? ` · ${took(n.avgMin)} avg` : ""}</span></span>
                  <Badge tone={d.active ? "good" : "warn"}>{d.active ? "Active" : "Paused"}</Badge>
                  <form action={reviewDoctorActiveAction}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="active" value={d.active ? "no" : "yes"} /><SubmitButton className={aBtnQuiet}>{d.active ? "Pause" : "Activate"}</SubmitButton></form>
                  <div className="flex w-full flex-wrap items-center gap-3">
                    {d.signature
                      // eslint-disable-next-line @next/next/no-img-element -- a small stored data URL
                      ? <span className="flex h-16 w-48 items-center justify-center rounded-lg border border-line bg-white px-2"><img src={d.signature} alt={`${drName(d.name)}'s signature`} className="max-h-14 max-w-full object-contain" /></span>
                      : <span className="rounded-lg border border-dashed border-line px-3 py-2 text-sm text-muted">No signature yet</span>}
                    <details className="w-full sm:w-auto sm:flex-1">
                      <summary className="cursor-pointer text-sm font-semibold text-accent">{d.signature ? "Change signature" : "Add signature"}</summary>
                      <div className="mt-2"><SignaturePad id={d.id} name={drName(d.name)} has={Boolean(d.signature)} /></div>
                    </details>
                  </div>
                </li>
              );
            })}
            {!docs.length && <li className="py-3 text-sm text-muted">No doctors yet. Calls wait here until you add one.</li>}
          </ul>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Cases {open > 0 && <span className="ml-1 text-sm font-normal text-muted">({open} waiting)</span>}</h2>
          <Tabs active={show} items={[{ key: "all", label: "All", href: "/admin/reviews" }, { key: "open", label: "Waiting", href: "/admin/reviews?show=open" }, { key: "done", label: "Reviewed", href: "/admin/reviews?show=done" }]} />
        </div>
        <ul className="divide-y divide-line">
          {list.map((c) => {
            const st = status(c);
            const flagged = /^\s*urgent/i.test(c.notes);
            return (
              <li key={c.id} className="flex flex-col gap-1.5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12.5px] font-semibold text-muted">{caseRef(c.id)}</span>
                  {c.urgent && <Badge tone="bad">Urgent</Badge>}
                  {flagged && <Badge tone="bad">Doctor flagged urgent</Badge>}
                  <Badge tone={st.tone}>{st.label}</Badge>
                  {c.rx.length > 0 && <Badge tone="good">Prescription · {c.rx.length}</Badge>}
                  <span className="ml-auto text-sm text-muted">{when.format(new Date(c.created_at))}</span>
                </div>
                <p className="text-[14px] font-semibold">{c.headline || "Pove call"}</p>
                <p className="text-sm text-muted">
                  {c.email ?? "Guest"} · {c.doctor ? drName(c.doctor) : "no doctor"}{c.minutes != null ? ` · reviewed in ${took(c.minutes)}` : ""}{c.tried.length > 1 ? ` · moved ${c.tried.length - 1}×` : ""}
                </p>
                {c.notes && <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm whitespace-pre-line">{c.notes}</p>}
                {c.rx.length > 0 && <ul className="text-sm text-muted">{c.rx.map((l, i) => <li key={i}>· {l.plain}</li>)}</ul>}
                <div className="flex gap-2">
                  <Link href={`/admin/dr-pove?call=${c.call_id}#call-${c.call_id}`} className="text-sm font-semibold text-accent">Open the call</Link>
                  {c.status !== "reviewed" && <form action={reassignReviewAction} className="ml-auto"><input type="hidden" name="id" value={c.id} /><SubmitButton className={aBtnQuiet}>Send to next doctor</SubmitButton></form>}
                </div>
              </li>
            );
          })}
          {!list.length && <li className="py-3 text-sm text-muted">{cases.length ? "Nothing here." : "No cases yet. Each finished Pove call shows up here (run SQL 43 first)."}</li>}
        </ul>
      </Card>
    </>
  );
}
