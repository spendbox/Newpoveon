import type { Metadata } from "next";
import { getAdminRxByRef } from "@/lib/doctors/admin-rx";
import { PoveonMark } from "@/components/poveon-mark";
import { Icon } from "@/components/icons";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check a prescription", robots: { index: false, follow: false } };

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => `${w[0].toUpperCase()}.`).join(" ");

/** The QR code on a prescription leads here, so a pharmacist can check it is real. Shows no private details. */
export default async function VerifyRx({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const r = await getAdminRxByRef(decodeURIComponent(ref)).catch(() => null);
  return (
    <main className="mx-auto grid min-h-[80vh] max-w-lg content-start gap-4 px-4 py-8">
      <div className="flex items-center gap-2"><PoveonMark size={28} /><b className="text-lg">{site.appName}</b><span className="ml-auto text-sm text-muted">Prescription check</span></div>
      {r ? (
        <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
          <div className="flex items-center gap-3 bg-brand px-5 py-4 text-white">
            <span className="grid size-10 place-items-center rounded-full bg-white/15"><Icon name="check" size={22} strokeWidth={2.5} /></span>
            <span><b className="block text-lg">Real prescription</b><span className="text-sm text-white/80">Written by a licensed doctor through {site.appName}</span></span>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4 text-sm">
            <div><dt className="text-muted">Reference</dt><dd className="font-mono font-semibold">{r.ref}</dd></div>
            <div><dt className="text-muted">Issued</dt><dd className="font-semibold">{when.format(new Date(r.created_at))}</dd></div>
            <div><dt className="text-muted">Doctor</dt><dd className="font-semibold">{r.doctor_name}</dd></div>
            <div><dt className="text-muted">Licence</dt><dd className="font-semibold">{r.doctor_mdcn || "-"}</dd></div>
            <div className="col-span-2"><dt className="text-muted">Patient</dt><dd className="font-semibold">{initials(r.patient_name)} <span className="font-normal text-muted">(initials only, for privacy)</span></dd></div>
          </dl>
          <div className="border-t border-line px-5 py-4">
            <p className="mb-2 text-xs font-bold tracking-wider text-brand uppercase">Medicines on this prescription</p>
            <ol className="grid gap-2">
              {r.rx.map((l, i) => (
                <li key={i} className="flex gap-3 text-sm"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{i + 1}</span><span><b>{l.drug ? `${l.drug}${l.strength ? ` ${l.strength}` : ""}` : l.raw}</b><span className="block text-muted">{l.drug ? l.plain.replace(/^[^:]+:\s*/, "") : l.plain}</span></span></li>
              ))}
            </ol>
          </div>
          <p className="border-t border-line bg-surface-2 px-5 py-3 text-[12.5px] text-muted">Check that the medicines match the paper or PDF in front of you. Questions? Call {site.legal.phone}.</p>
        </section>
      ) : (
        <section className="rounded-3xl border border-line bg-surface p-5">
          <p className="mb-1 flex items-center gap-2 text-lg font-bold text-act-text"><Icon name="warning" size={22} strokeWidth={2.2} />We couldn&rsquo;t find this prescription</p>
          <p className="text-sm text-muted">The code <span className="font-mono font-semibold">{decodeURIComponent(ref).slice(0, 20)}</span> doesn&rsquo;t match any prescription from {site.appName}. Please don&rsquo;t dispense from it. Call us on {site.legal.phone} if you&rsquo;re not sure.</p>
        </section>
      )}
    </main>
  );
}
