import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { drName, FINISH_WITHIN_H, type CaseView } from "@/lib/doctors/reviews";
import { SEE_DOCTOR } from "@/lib/pove-call/util";
import { ReviewForm } from "./review-form";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const tone = { act: "bg-act-bg text-act-text", check: "bg-sun-soft text-[#6b4700]", good: "bg-good-bg text-good-text" } as const;

function Block({ title, icon, children }: { title: string; icon?: IconName; children: ReactNode }) {
  return (
    <section className="rounded-[22px] border border-line bg-surface p-4 md:p-5">
      <h2 className="flex items-center gap-2 text-[13px] font-bold tracking-wide text-muted uppercase">{icon && <Icon name={icon} size={15} strokeWidth={2} />}{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
function Items({ items }: { items: string[] }) {
  return <ul className="flex flex-col gap-1.5">{items.map((x, i) => <li key={i} className="flex gap-2 text-[15px] leading-snug"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#136F58]" />{x}</li>)}</ul>;
}

export function Shell({ children, refText }: { children: ReactNode; refText?: string }) {
  return (
    <main className="min-h-screen w-full bg-ground pb-20">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
          <span className="flex items-center gap-3"><Logo /><span className="rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary">Doctor review</span></span>
          {refText && <span className="font-mono text-[13px] font-semibold text-muted">{refText}</span>}
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 pt-5 md:px-8 md:pt-8">{children}</div>
    </main>
  );
}

/** The case and the review form. */
export function CaseScreen({ view, token, sp }: { view: CaseView; token: string; sp: Record<string, string | string[] | undefined> }) {
  const { review: r, call, doctor } = view;
  const s = call.summary;
  const sd = call.see_doctor ? SEE_DOCTOR[call.see_doctor] : null;
  const done = sp.done === "1" || sp.done === "2";
  const err = typeof sp.err === "string" ? sp.err.slice(0, 200) : "";
  const reviewed = r.status === "reviewed";
  const due = r.assigned_at && !reviewed ? new Date(new Date(r.assigned_at).getTime() + FINISH_WITHIN_H * 3_600_000) : null;

  return (
    <Shell refText={view.ref}>
      {done && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-good-bg px-4 py-3 text-[15px] font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.4} />{sp.done === "1" ? "Sent to the patient. We've emailed you a confirmation." : "Changes sent. We've emailed you a copy."}</p>}
      {err && <p role="alert" className="mb-4 rounded-2xl bg-act-bg px-4 py-3 text-[15px] font-semibold text-act-text">{err}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {r.urgent && <span className="rounded-full bg-act-bg px-3 py-1 text-[13px] font-bold text-act-text">Urgent</span>}
        {reviewed ? <span className="rounded-full bg-good-bg px-3 py-1 text-[13px] font-bold text-good-text">Reviewed {r.reviewed_at ? when.format(new Date(r.reviewed_at)) : ""}</span>
          : due && <span className="rounded-full bg-surface-2 px-3 py-1 text-[13px] font-semibold text-muted">Please finish by {when.format(due)}</span>}
      </div>
      <h1 className="mt-3 text-[26px] leading-tight font-bold md:text-[30px]">{s.headline || "Dr. Pove call"}</h1>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[15px] text-muted">
        <span className="font-semibold text-ink">{view.age} · {view.sex}</span>
        {view.forFamily && <span>Call made for {view.forFamily}</span>}
        <span>Call on {when.format(new Date(call.created_at))}</span>
      </p>

      <a href="#your-review" className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#136F58] px-6 text-[15.5px] font-bold text-white lg:hidden">{reviewed ? "See or change your review" : "Write your review"} <Icon name="arrowRight" size={17} strokeWidth={2.2} className="rotate-90" /></a>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex flex-col gap-3">
          {sd && <p className={`rounded-[18px] px-4 py-3 text-[15px] font-bold ${tone[sd.tone]}`}>Dr. Pove advised: {sd.label}{s.see_doctor_reason ? <span className="mt-1 block text-[14px] font-medium">{s.see_doctor_reason}</span> : null}</p>}
          <Block title="What the patient said" icon="chat"><Items items={s.told_me} /></Block>
          {s.may_be.length > 0 && <Block title="What Dr. Pove thought it may fit" icon="stethoscope"><Items items={s.may_be} /></Block>}
          {s.can_do.length > 0 && <Block title="Dr. Pove's advice" icon="clipboard"><Items items={s.can_do} /></Block>}
          {(s.plan?.length ?? 0) > 0 && <Block title="Their checklist" icon="check"><Items items={s.plan!.map((p) => `${p.task} (${p.when === "daily" ? "every day" : p.when === "today" ? "today" : "this week"})`)} /></Block>}
          {s.med_plan && (
            <Block title="Over-the-counter medicine plan sent" icon="pill">
              {s.med_plan.items.length ? <Items items={s.med_plan.items.map((i) => `${i.name}: ${i.dose}`)} /> : <p className="text-[15px] text-muted">None passed the safety checks.</p>}
              {s.med_plan.left_out > 0 && <p className="mt-2 text-[13.5px] text-muted">{s.med_plan.left_out} left out by the safety checks.</p>}
            </Block>
          )}
          {s.warning_signs.length > 0 && <Block title="Warning signs given" icon="alert"><Items items={s.warning_signs} /></Block>}
          {(s.tests?.length ?? 0) > 0 && <Block title="Tests suggested" icon="flask"><Items items={s.tests!} /></Block>}
          <Block title="Health details on file" icon="user">
            <dl className="grid gap-2 text-[15px] sm:grid-cols-[150px_1fr]">
              <dt className="text-muted">Allergies</dt><dd className="font-medium">{view.health.allergies}</dd>
              <dt className="text-muted">Conditions</dt><dd className="font-medium">{view.health.conditions}</dd>
              <dt className="text-muted">Medicines they take</dt><dd className="font-medium">{view.health.medicines}</dd>
              {view.health.pregnant && <><dt className="text-muted">Pregnant</dt><dd className="font-medium capitalize">{view.health.pregnant}</dd></>}
            </dl>
            {(s.med_review?.length ?? 0) > 0 && <div className="mt-3 border-t border-line pt-3"><p className="mb-1 text-[13px] font-semibold text-muted">Dr. Pove&apos;s notes on their medicines</p><Items items={s.med_review!} /></div>}
          </Block>
          {view.earlier.length > 0 && (
            <Block title="Earlier calls" icon="clock">
              <ul className="flex flex-col gap-2">{view.earlier.map((e, i) => <li key={i} className="text-[15px]"><span className="text-muted">{when.format(new Date(e.when))}:</span> {e.headline}{e.doctorNote && <span className="mt-0.5 block text-[13.5px] text-muted">Doctor&apos;s note: {e.doctorNote}</span>}</li>)}</ul>
            </Block>
          )}
          <details className="group rounded-[22px] border border-line bg-surface p-4 md:p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-bold tracking-wide text-muted uppercase"><span className="flex items-center gap-2"><Icon name="chat" size={15} strokeWidth={2} />The whole conversation ({call.transcript.length} turns)</span><Icon name="arrowRight" size={16} className="transition group-open:rotate-90" /></summary>
            <ol className="mt-3 flex flex-col gap-2">
              {call.transcript.map((t, i) => (
                <li key={i} className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-[14.5px] leading-snug ${t.role === "user" ? "self-end bg-[#136F58]/10" : "self-start bg-surface-2"}`}>
                  <span className="block text-[11.5px] font-bold text-muted">{t.role === "user" ? "Patient" : "Dr. Pove"}</span>{t.text}
                </li>
              ))}
            </ol>
          </details>
        </div>

        <aside id="your-review" className="scroll-mt-4 lg:sticky lg:top-6">
          <div className="rounded-[26px] border border-line bg-surface p-4 shadow-[0_12px_40px_-24px_rgb(16_34_29/.35)] md:p-5">
            <h2 className="text-[18px] font-bold">Your review</h2>
            <p className="mb-4 text-[14px] text-muted">{reviewed ? "Sent. You can still make changes until the link expires." : "Check Dr. Pove's advice, then confirm."}</p>
            <ReviewForm token={token} reviewed={reviewed} doctor={drName(doctor.name)} initial={{ agree: r.agree, notes: r.notes, prescription: r.prescription }} />
          </div>
          <p className="mt-3 px-2 text-[12.5px] text-subtle">This case is for you only. Dr. Pove is an AI; you are the licensed doctor. If it looks like an emergency, start your note with URGENT: the patient and the Poveon team both see it.</p>
        </aside>
      </div>
    </Shell>
  );
}
