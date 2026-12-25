import { PoveonMark } from "@/components/poveon-mark";
import type { RxLine } from "@/lib/doctors/rx";

type Line = Pick<RxLine, "raw" | "plain"> & Partial<Pick<RxLine, "drug" | "strength" | "dose" | "route" | "often" | "timing" | "duration">>;
const cap = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const dash = (s?: string) => (s && s.trim() ? s : "-");

/** The prescription as it will look on paper: the same layout as the PDF, drawn on screen. */
export function RxPaper({ refCode = "RX-······", date = new Date(), patient, diagnosis, rx, advice, followUp, doctor }: {
  refCode?: string; date?: Date;
  patient: { name?: string; age?: string; sex?: string; weight?: string; phone?: string; address?: string };
  diagnosis?: string; rx: Line[]; advice?: string; followUp?: string;
  doctor: { name: string; mdcn: string; signature: string | null } | null;
}) {
  const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(date);
  const notes = ([["Advice", advice], ["Follow-up", followUp]] as const).filter(([, v]) => v?.trim());
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white text-[#10221d] shadow-[0_8px_30px_-12px_rgba(16,34,29,0.25)]">
      {/* Letterhead */}
      <div className="relative overflow-hidden bg-[#136f58] px-4 py-4 text-white sm:px-5">
        <span aria-hidden className="absolute -top-16 -right-10 size-44 rounded-full bg-white/8" />
        <span aria-hidden className="absolute -right-6 bottom-[-40px] size-24 rounded-full bg-white/8" />
        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-white"><PoveonMark size={26} /></span>
            <span><b className="block text-lg leading-tight">Poveon</b><span className="text-[11px] text-white/75">Digital health</span></span>
          </div>
          <div className="text-right">
            <span className="block text-[9px] font-bold tracking-[0.14em] text-[#8fd3bf]">MEDICAL PRESCRIPTION</span>
            <b className="block font-mono text-base leading-tight">{refCode}</b>
            <span className="text-[11px] text-white/75">Issued {when}</span>
          </div>
        </div>
      </div>
      <div className="flex h-1"><span className="w-[62%] bg-[#3fa88a]" /><span className="w-[24%] bg-[#8fd3bf]" /><span className="flex-1 bg-[#e5d14d]" /></div>

      <div className="grid gap-4 p-4 sm:p-5">
        {/* Patient */}
        <div className="rounded-xl border border-[#dce6e2] border-l-4 border-l-[#136f58] bg-[#f1f8f5] px-3.5 py-3">
          <p className="text-[9px] font-bold tracking-[0.14em] text-[#136f58]">PATIENT</p>
          <p className={`text-[15.5px] font-bold ${patient.name ? "" : "text-[#9aa8a3]"}`}>{patient.name || "Patient name"}</p>
          <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4">
            {([["Age", patient.age], ["Sex", patient.sex], ["Weight", patient.weight], ["Phone", patient.phone]] as const).map(([k, val]) => (
              <div key={k} className="min-w-0"><dt className="text-[10px] text-[#8b9994]">{k}</dt><dd className="truncate text-[12.5px] font-semibold">{dash(val)}</dd></div>
            ))}
            {patient.address?.trim() && <div className="col-span-full"><dt className="text-[10px] text-[#8b9994]">Address</dt><dd className="text-[12.5px]">{patient.address}</dd></div>}
          </dl>
        </div>

        {diagnosis?.trim() && <div><p className="text-[9px] font-bold tracking-[0.14em] text-[#136f58]">DIAGNOSIS / REASON</p><p className="text-sm">{diagnosis}</p></div>}

        {/* Medicines */}
        <div>
          <div className="mb-2 flex items-center gap-3">
            <span className="font-serif text-4xl leading-none font-bold text-[#136f58] italic">&#8478;</span>
            <span><b className="block text-sm">{rx.length} {rx.length === 1 ? "medicine" : "medicines"}</b><span className="text-[11px] text-[#5e706a]">Dispense as written</span></span>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#dce6e2]">
            <div className="hidden grid-cols-[28px_1.6fr_0.7fr_0.7fr_1fr_0.7fr] bg-[#10221d] px-2 py-1.5 text-[9px] font-bold tracking-wider text-white sm:grid">
              <span>#</span><span>MEDICINE</span><span>DOSE</span><span>ROUTE</span><span>HOW OFTEN</span><span>DURATION</span>
            </div>
            {rx.length ? rx.map((l, i) => {
              const parsed = Boolean(l.drug && (l.dose || l.route || l.often || l.duration));
              return (
                <div key={i} className={`grid grid-cols-[28px_1fr] gap-y-1 px-2 py-2.5 text-[12.5px] sm:grid-cols-[28px_1.6fr_0.7fr_0.7fr_1fr_0.7fr] ${i % 2 ? "bg-white" : "bg-[#f8fbfa]"} ${i ? "border-t border-[#e3ece8]" : ""}`}>
                  <span className="grid size-5 place-items-center rounded-full bg-[#136f58] text-[10px] font-bold text-white">{i + 1}</span>
                  <span className="min-w-0"><b className="block">{l.drug ? `${l.drug}${l.strength ? ` ${l.strength}` : ""}` : l.raw}</b><span className="block truncate font-mono text-[10px] text-[#8b9994]">{l.raw}</span></span>
                  {parsed ? (
                    <div className="col-start-2 mt-1 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:contents">
                      {([["Dose", dash(l.dose || l.strength)], ["Route", dash(cap(l.route))], ["How often", dash([cap(l.often), l.timing].filter(Boolean).join(", "))], ["Duration", dash(l.duration?.replace(/^for /, ""))]] as const).map(([k, val]) => (
                        <span key={k} className="min-w-0 sm:mt-0"><i className="block text-[10px] text-[#8b9994] not-italic sm:hidden">{k}</i>{val}</span>
                      ))}
                    </div>
                  ) : <span className="col-start-2 text-[#5e706a] sm:col-span-4 sm:col-start-auto">See as written</span>}
                </div>
              );
            }) : <p className="px-3 py-4 text-center text-[12.5px] text-[#9aa8a3]">Medicines you type show here.</p>}
          </div>
        </div>

        {notes.length > 0 && (
          <div className={`grid gap-3 ${notes.length === 2 ? "sm:grid-cols-[1.6fr_1fr]" : ""}`}>
            {notes.map(([k, val]) => <div key={k} className="rounded-xl border border-[#dce6e2] px-3 py-2.5"><p className="text-[9px] font-bold tracking-[0.14em] text-[#136f58]">{k.toUpperCase()}</p><p className="text-[12.5px]">{val}</p></div>)}
          </div>
        )}

        {/* Prescriber */}
        <div className="flex flex-wrap items-end gap-4 rounded-xl border border-[#dce6e2] bg-[#f1f8f5] px-3.5 py-3">
          <div className="min-w-[140px] flex-1">
            <p className="text-[9px] font-bold tracking-[0.14em] text-[#136f58]">PRESCRIBED BY</p>
            <p className={`text-[14px] font-bold ${doctor ? "" : "text-[#9aa8a3]"}`}>{doctor?.name || "Choose a doctor"}</p>
            {doctor?.mdcn && <p className="text-xs text-[#5e706a]">{doctor.mdcn}</p>}
            <p className="text-[11px] text-[#8b9994]">Licensed medical practitioner</p>
          </div>
          <div className="w-40">
            <div className="flex h-12 items-end">
              {/* eslint-disable-next-line @next/next/no-img-element -- small stored signature picture */}
              {doctor?.signature && <img src={doctor.signature} alt="" className="max-h-12 max-w-full object-contain" />}
            </div>
            <div className="border-t border-[#10221d] pt-1 text-[10px] text-[#5e706a]">Signature and stamp</div>
          </div>
          <div className="grid size-14 place-items-center rounded-md border border-dashed border-[#c7d5cf] text-center text-[8px] leading-tight text-[#8b9994]">QR check<br />code</div>
        </div>
      </div>
    </div>
  );
}
