import Link from "next/link";
import { Icon } from "@/components/icons";
import type { MedPlan } from "@/lib/meds/safety";

const when = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
export const sentAt = (iso: string) => when.format(new Date(iso));

/** One medicine plan: the medicines that passed the safety checks, with the dose for the person's age, then what was left out and why. */
export function PlanView({ plan, person, created, callId }: { plan: MedPlan; person: string | null; created: string; callId: string | null }) {
  return (
    <div className="max-w-3xl">
      <Link href="/account/medicines" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Medicines</Link>
      <p className="text-[12.5px] font-bold tracking-wide text-[#136F58] uppercase">Medicine plan{person ? ` · for ${person}` : ""}</p>
      <h1 className="mt-1 text-[26.5px] leading-tight font-bold">{plan.items.length ? plan.items.map((i) => i.name.split(" (")[0]).join(", ") : "No medicines this time"}</h1>
      <p className="mt-1.5 text-[13px] text-muted">Sent by Pove {sentAt(created)}{callId ? <> · <Link href={`/account/dr-pove/${callId}`} className="font-semibold text-ink underline">see the call</Link></> : null}</p>

      <div className="mt-4 flex gap-3 rounded-[var(--radius-lg)] border border-[#F2D58A] bg-sun-soft p-4 text-[14px] text-[#5a3d00]">
        <Icon name="shield" size={20} strokeWidth={2.2} className="mt-0.5 shrink-0" />
        <span><b>Show this to a pharmacist before you buy.</b> Pove is an AI, not a pharmacist or doctor. These are over-the-counter medicines only, checked against the details below.</span>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {plan.items.map((m) => (
          <article key={m.slug} className="overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface">
            <header className="flex items-start gap-3 border-b border-line bg-[#F6FAF8] p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#136F58] text-white"><Icon name="pill" size={22} strokeWidth={2} /></span>
              <div className="min-w-0">
                <h2 className="text-[16.5px] leading-snug font-bold">{m.name}</h2>
                <p className="text-[13px] text-muted">{m.reason}</p>
                <p className="mt-1 text-[12.5px] text-subtle">Sold as: {m.brands.join(", ")}</p>
              </div>
            </header>
            <div className="grid gap-4 p-4">
              <div>
                <h3 className="text-[12.5px] font-bold tracking-wide text-muted uppercase">How to take it</h3>
                <p className="mt-1 text-[15px] font-semibold">{m.dose}</p>
                <p className="mt-1 text-[13.5px] text-muted">For up to {m.days} day{m.days === 1 ? "" : "s"}. {m.seeDoctor}</p>
              </div>
              {m.warn.length > 0 && <ul className="flex flex-col gap-1.5">{m.warn.map((w) => <li key={w} className="flex gap-2 rounded-[var(--radius-md)] bg-sun-soft px-3 py-2 text-[13.5px] text-[#5a3d00]"><Icon name="info" size={17} strokeWidth={2.2} className="mt-0.5 shrink-0" />{w}</li>)}</ul>}
              {m.notIf.length > 0 && (
                <div>
                  <h3 className="text-[12.5px] font-bold tracking-wide text-muted uppercase">Don&apos;t use it if</h3>
                  <ul className="mt-1 list-disc pl-5 text-[13.5px] text-muted">{m.notIf.map((x) => <li key={x} className="mt-0.5">{x}</li>)}</ul>
                </div>
              )}
              <div>
                <h3 className="text-[12.5px] font-bold tracking-wide text-muted uppercase">Possible side effects</h3>
                <p className="mt-1 text-[13.5px] text-muted">{m.sideEffects.join(". ")}.</p>
              </div>
              {m.note && <p className="rounded-[var(--radius-md)] bg-surface-2 px-3 py-2 text-[13px]"><b>Poveon pharmacist:</b> {m.note}</p>}
            </div>
          </article>
        ))}
      </div>

      {plan.review.length > 0 && (
        <section className="mt-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
          <h2 className="flex items-center gap-2 text-[15px] font-bold"><Icon name="clipboard" size={18} strokeWidth={2} className="text-[#136F58]" /> Your medicines: things to check</h2>
          <ul className="mt-2 flex flex-col gap-2 text-[14px] text-muted">{plan.review.map((r) => <li key={r} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#136F58]" />{r}</li>)}</ul>
        </section>
      )}

      {plan.left_out.length > 0 && (
        <details className="group mt-3 rounded-[var(--radius-lg)] border border-line bg-surface">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
            <span>Left out for safety ({plan.left_out.length})</span><Icon name="arrowRight" size={16} strokeWidth={2.2} className="transition group-open:rotate-90" />
          </summary>
          <ul className="flex flex-col gap-3 border-t border-line p-4">{plan.left_out.map((l) => (
            <li key={l.slug}><p className="text-[14px] font-semibold">{l.name}</p><p className="text-[13.5px] text-muted">{l.why.join(" ")}</p></li>
          ))}</ul>
        </details>
      )}

      <details className="group mt-3 rounded-[var(--radius-lg)] border border-line bg-surface">
        <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
          <span>What was checked</span><Icon name="arrowRight" size={16} strokeWidth={2.2} className="transition group-open:rotate-90" />
        </summary>
        <ul className="flex flex-wrap gap-2 border-t border-line p-4">{plan.checked.map((c) => <li key={c} className="rounded-full bg-surface-2 px-3 py-1.5 text-[13px]">{c}</li>)}</ul>
        {!person && <p className="px-4 pb-4 text-[13px] text-muted">Something wrong? <Link href="/account/health" className="font-semibold text-ink underline">Update your health details</Link>.</p>}
      </details>

      <section className="mt-3 flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[#BFE3D5] bg-[#EAF4EF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-[14px] text-[#0F5A48]">Want a pharmacist to go through it with you?</span>
        <Link href="/doctor?type=pharmacist" className="inline-flex min-h-[44px] shrink-0 items-center justify-center self-start rounded-full bg-[#136F58] px-5 text-[13.5px] font-bold text-white sm:self-auto">Ask our team</Link>
      </section>
      <p className="mt-4 text-[12px] text-subtle">Go to hospital or call 112 for trouble breathing, swelling of the face or lips, chest pain, fits, or if they get much worse. Stop the medicine and get help if a new rash or a bad reaction appears.</p>
    </div>
  );
}
