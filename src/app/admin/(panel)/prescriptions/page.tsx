export const dynamic = "force-dynamic";
import { listReviewDoctors } from "@/lib/doctors/reviews";
import { drName, mdcnText } from "@/lib/doctors/review-lines";
import { listAdminRx, type AdminRx } from "@/lib/doctors/admin-rx";
import { aBtnQuiet, Card, H1 } from "../../ui";
import { RxForm } from "./rx-form";
import { AutoDownload } from "./auto-download";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** Write a prescription for anyone (in the app or not) and download it as a PDF. */
export default async function PrescriptionsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const docs = await listReviewDoctors();
  let list: AdminRx[] = [];
  let setupErr = "";
  try { list = await listAdminRx(100); } catch (e) { setupErr = (e as Error).message; }
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const shown = q ? list.filter((r) => `${r.patient_name} ${r.ref} ${r.patient_phone ?? ""} ${r.doctor_name}`.toLowerCase().includes(q)) : list;
  const made = typeof sp.made === "string" ? list.find((r) => r.id === sp.made) : undefined;
  return (
    <>
      <H1 sub="Write a prescription for any patient, whether or not they use the app, and download it as a PDF with the prescribing doctor's name and MDCN number.">Prescriptions</H1>
      {setupErr && <p role="alert" className="mb-3 rounded-lg bg-check-bg px-3 py-2 text-sm font-semibold text-check-text">{setupErr}</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {made && (
        <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">
          Saved {made.ref} for {made.patient_name}. Your download should start. If not, <a href={`/admin/rx/${made.id}/pdf`} className="underline">download the PDF</a>.
          <AutoDownload href={`/admin/rx/${made.id}/pdf`} />
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <h2 className="mb-3 text-base font-semibold">New prescription</h2>
          <RxForm doctors={docs.map((d) => ({ id: d.id, label: `${drName(d.name)}${d.mdcn ? ` · ${mdcnText(d.mdcn)}` : ""}${d.active ? "" : " (paused)"}`, ok: !!d.mdcn?.trim() }))} />
        </Card>
        <Card>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{list.length} {list.length === 1 ? "prescription" : "prescriptions"}</h2>
            <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search name, ref or phone" className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-sm" /></form>
          </div>
          <ul className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{r.patient_name}</b>
                  <span className="block truncate text-sm text-muted">{r.ref} · {when.format(new Date(r.created_at))} · {r.doctor_name}</span>
                  <span className="block truncate text-[13px] text-subtle">{r.rx.map((x) => x.drug || x.raw).join(", ")}</span>
                </span>
                <a href={`/admin/rx/${r.id}/pdf?view=1`} target="_blank" className={aBtnQuiet}>View</a>
                <a href={`/admin/rx/${r.id}/pdf`} className={aBtnQuiet}>Download</a>
              </li>
            ))}
            {!shown.length && !setupErr && <li className="py-3 text-sm text-muted">{q ? "Nothing matches that search." : "No prescriptions yet."}</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
