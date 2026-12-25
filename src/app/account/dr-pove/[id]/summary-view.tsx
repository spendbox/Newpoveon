import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { callSummary, summaryMissing, type Call } from "@/lib/pove-call/server";
import { RetrySummary } from "./retry-summary";
import { guessDob, planItems, SEE_DOCTOR, type NewPerson } from "@/lib/pove-call/util";
import { RELATION_LABEL, RELATIONS } from "@/lib/family/members";
import { savePersonAction } from "./actions";
import type { PatientReview } from "@/lib/doctors/reviews";

/** What the "people from this call" card needs: the patient's families and who's already saved, or "guest" before they have an account. */
export type PeopleCtx = { families: { id: string; name: string }[]; memberNames: string[]; error?: { index: number; message: string } } | "guest";

const tone = { act: "bg-act-bg text-act-text", check: "bg-sun-soft text-[#6b4700]", good: "bg-good-bg text-good-text" } as const;

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      <ul className="mt-1.5 list-disc pl-5 text-[15px] text-muted">{items.map((x) => <li key={x} className="mt-1">{x}</li>)}</ul>
    </section>
  );
}

/** What the Poveon team can do next: help them see a doctor fast, collect samples for tests, or connect a licensed physician. */
function TeamHelp({ urgent, tests }: { urgent: boolean; tests: boolean }) {
  const rows: [IconName, string, string, string][] = [
    ["stethoscope", urgent ? "Need to see a doctor soon? Our team can help you see one quickly." : "Our team can help you find the right doctor or clinic.", "/doctor?type=see-doctor", "Chat with our team"],
    ...(tests ? [["flask", "Do the tests with us. We collect your sample at home or at a partner lab.", "/home-tests", "Arrange tests"] as [IconName, string, string, string]] : []),
    ["chat", "Need a prescription, or a doctor to explain something? We can connect you with a licensed physician.", "/doctor?type=physician", "Talk to a physician"],
  ];
  return (
    <section className="mt-3 rounded-[var(--radius-lg)] border border-[#BFE3D5] bg-[#EAF4EF] p-4">
      <h2 className="text-[16px] font-bold text-[#0F5A48]">The Poveon team can help</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {rows.map(([icon, text, href, cta]) => (
          <li key={href} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2.5 text-[15px]"><Icon name={icon} size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-[#136F58]" />{text}</span>
            <Link href={href} className="inline-flex min-h-[44px] shrink-0 items-center justify-center self-start rounded-full bg-[#136F58] px-5 sm:self-auto text-[14.5px] font-bold text-white">{cta}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const relWord = (p: NewPerson) => (p.relation === "other" ? "" : RELATION_LABEL[p.relation].toLowerCase());
const field = "mt-1 block min-h-[46px] w-full rounded-[var(--radius-md)] border border-line-strong bg-white px-3 text-[16px]";

/**
 * Loved ones the call was about who aren't in My family yet. Nothing is saved until the patient checks
 * the details, ticks the consent box and taps Save. Pove suggests a family to put them in.
 */
function People({ callId, people, ctx }: { callId: string; people: NewPerson[]; ctx: PeopleCtx }) {
  const names = new Set(ctx === "guest" ? [] : ctx.memberNames.map((n) => n.split(" ")[0].toLowerCase()));
  const shown = people.map((p, i) => ({ p, i })).filter(({ p }) => p.saved_id || !names.has(p.name.split(" ")[0].toLowerCase()));
  if (!shown.length) return null;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section id="people" className="scroll-mt-20 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 text-[16px] font-bold"><Icon name="family" size={18} strokeWidth={2} className="text-[#136F58]" /> Save them to your family</h2>
      <p className="mt-1 text-[14.5px] text-muted">Pove heard about {shown.length === 1 ? "someone" : "people"} you look after. Save {shown.length === 1 ? "them" : "each one"} to My family to keep their health in one place, run their checks and call about them again.</p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {shown.map(({ p, i }) => {
          const who = [relWord(p), p.age_years > 0 ? `about ${p.age_years}` : p.age_years === 0 ? "a baby" : ""].filter(Boolean).join(", ");
          if (p.saved_id) return (
            <li key={i} className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-good-bg px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-2 text-[15px] font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.4} className="shrink-0" /> {p.name} is in My family</span>
              <Link href={`/account/family/${p.saved_id}`} className="inline-flex min-h-[44px] shrink-0 items-center justify-center self-start rounded-full border border-line-strong bg-white px-5 text-[14.5px] font-semibold sm:self-auto">Open {p.name.split(" ")[0]}&apos;s profile</Link>
            </li>
          );
          if (ctx === "guest") return (
            <li key={i} className="rounded-[var(--radius-md)] border border-line bg-white px-3.5 py-3 text-[15px]"><span className="font-semibold">{p.name}</span>{who ? <span className="text-muted"> · {who}</span> : null}<span className="mt-0.5 block text-[13.5px] text-muted">Keep your care above, then save {p.name.split(" ")[0]} to your family from this summary.</span></li>
          );
          const err = ctx.error?.index === i ? ctx.error.message : "";
          const suggested = ctx.families.find((f) => f.name.toLowerCase() === p.family.toLowerCase()) ?? (ctx.families.length === 1 ? ctx.families[0] : undefined);
          return (
            <li key={i}>
              <details open={!!err} className="group rounded-[var(--radius-md)] border border-line bg-white">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 text-[15px]"><span className="font-semibold">{p.name}</span>{who ? <span className="text-muted"> · {who}</span> : null}</span>
                  <span className="inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-[#136F58] px-4 text-[14px] font-bold text-white group-open:bg-surface-2 group-open:text-ink"><span className="group-open:hidden">Save</span><span className="hidden group-open:inline">Close</span></span>
                </summary>
                <form action={savePersonAction} className="grid gap-3 border-t border-line px-3.5 pt-3 pb-4 sm:grid-cols-2">
                  <input type="hidden" name="call" value={callId} />
                  <input type="hidden" name="index" value={i} />
                  <label className="text-[13.5px] font-semibold">Name<input name="name" defaultValue={p.name} required maxLength={40} className={field} /></label>
                  <label className="text-[13.5px] font-semibold">They are your<select name="relation" defaultValue={p.relation} className={field}>{RELATIONS.map((r) => <option key={r} value={r}>{RELATION_LABEL[r]}</option>)}</select></label>
                  <label className="text-[13.5px] font-semibold">Date of birth<input type="date" name="dob" defaultValue={guessDob(p.age_years)} max={today} required className={field} />{p.age_years > 0 && <span className="mt-1 block text-[12.5px] font-normal text-muted">A guess from their age. Change it if you know it.</span>}</label>
                  <fieldset className="text-[13.5px] font-semibold"><legend>Sex</legend>
                    <div className="mt-1 flex gap-2">{(["female", "male"] as const).map((x) => (
                      <label key={x} className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong text-[15px] font-medium has-[:checked]:border-[#136F58] has-[:checked]:bg-[#EAF4EF]"><input type="radio" name="sex" value={x} defaultChecked={p.sex === x} required className="accent-[#136F58]" />{x === "female" ? "Female" : "Male"}</label>
                    ))}</div>
                  </fieldset>
                  {ctx.families.length > 0 ? (
                    <label className="text-[13.5px] font-semibold sm:col-span-2">Add to a family<select name="family" defaultValue={suggested?.id ?? ""} className={field}><option value="">Not now (you can add them later)</option>{ctx.families.map((f) => <option key={f.id} value={f.id}>{f.name}{f.id === suggested?.id ? " (suggested)" : ""}</option>)}</select></label>
                  ) : <p className="text-[13.5px] text-muted sm:col-span-2">You can put them in a family later, from <Link href="/account/families" className="font-semibold text-ink underline">Families</Link>.</p>}
                  <label className="flex items-start gap-2.5 text-[14px] sm:col-span-2"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0 accent-[#136F58]" /><span>I&apos;m their parent or guardian, or they know I&apos;m adding them and agree that I can keep their health answers here.</span></label>
                  {err && <p role="alert" className="rounded-[var(--radius-md)] bg-act-bg px-3 py-2 text-[14px] font-semibold text-act-text sm:col-span-2">{err}</p>}
                  <button className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#136F58] px-6 text-[15px] font-bold text-white sm:col-span-2 sm:justify-self-start">Save {p.name.split(" ")[0]} to My family</button>
                </form>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The medicine plan this call sent (after the safety checks), with a link to the full plan. */
function MedPlanCard({ mp, guest }: { mp: NonNullable<ReturnType<typeof callSummary>>["med_plan"] & object; guest: boolean }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 text-[16px] font-bold"><Icon name="pill" size={18} strokeWidth={2} className="text-[#136F58]" /> Medicine plan{mp.person ? ` for ${mp.person}` : ""}</h2>
      {mp.items.length ? (
        <ul className="mt-2 flex flex-col gap-2">{mp.items.map((i) => <li key={i.name} className="text-[15px]"><b className="font-semibold">{i.name}</b><span className="block text-[14px] text-muted">{i.dose}</span></li>)}</ul>
      ) : <p className="mt-1 text-[15px] text-muted">The medicines discussed didn&apos;t pass the safety checks. Please ask a pharmacist.</p>}
      {mp.left_out > 0 && mp.items.length > 0 && <p className="mt-2 text-[13.5px] text-muted">{mp.left_out} left out for safety (see the plan).</p>}
      <p className="mt-3 rounded-[var(--radius-md)] bg-sun-soft px-3 py-2 text-[14px] text-[#5a3d00]">Show it to a pharmacist before you buy. Pove is an AI, not a pharmacist.</p>
      {!guest && mp.id && <Link href={`/account/medicines/${mp.id}`} className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#136F58] px-5 text-[14.5px] font-bold text-white">Open the full plan <Icon name="arrowRight" size={16} strokeWidth={2.2} /></Link>}
    </section>
  );
}

/** A doctor on Poveon's panel checked this call: who, whether they agree, their note and any prescription. */
function DoctorReview({ r }: { r: PatientReview }) {
  if (r.status === "pending") {
    return (
      <section className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-4">
        <Icon name="stethoscope" size={20} strokeWidth={2} className="mt-0.5 shrink-0 text-[#136F58]" />
        <p className="text-[15px]"><b className="font-semibold">A licensed doctor will review this call.</b><span className="block text-[14px] text-muted">You&apos;ll get an email when they have. They may add a note or a prescription.</span></p>
      </section>
    );
  }
  const day = r.reviewed_at ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(r.reviewed_at)) : "";
  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[#136F58]/30 bg-surface">
      <div className="flex items-center gap-3 bg-[#136F58] px-4 py-3 text-white">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15"><Icon name="stethoscope" size={20} strokeWidth={2} /></span>
        <span className="min-w-0"><b className="block text-[16px]">Reviewed by {r.doctor}</b><span className="block text-[13px] text-white/80">{r.mdcn ? `${r.mdcn} · ` : ""}{day}{r.edited ? " · updated" : ""}</span></span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <p className={`flex items-center gap-2 text-[15px] font-semibold ${r.agree ? "text-good-text" : "text-[#8a3a1f]"}`}><Icon name={r.agree ? "check" : "edit"} size={17} strokeWidth={2.4} />{r.agree ? "Agrees with Pove's plan" : "Changed part of the plan: please read the note"}</p>
        {r.notes && <p className="rounded-[var(--radius-md)] bg-surface-2 px-3.5 py-3 text-[15px] leading-6 whitespace-pre-line">{r.notes}</p>}
        {r.rx.length > 0 && (
          <div className="rounded-[var(--radius-md)] border border-line p-3.5">
            <h3 className="flex items-center gap-2 text-[15px] font-bold"><Icon name="pill" size={17} strokeWidth={2} className="text-[#136F58]" /> Prescription</h3>
            <ol className="mt-2 flex flex-col gap-2">{r.rx.map((l, i) => <li key={i} className="text-[15px] leading-snug"><b className="font-semibold">{l.drug}{l.strength ? ` ${l.strength}` : ""}</b><span className="block text-[14px] text-muted">{l.plain.slice(l.plain.indexOf(":") + 1).trim() || l.raw}</span></li>)}</ol>
            <p className="mt-3 text-[13px] text-muted">Show this to a pharmacist. Take it exactly as written and finish the course unless your doctor says otherwise.</p>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * The written summary after a call: the plan, what was said and what to do. `base` is where the call
 * pages live (/talk for a guest); `save` is shown under the headline (a guest's "keep your care" card).
 */
export function CallSummary({ call, base = "/account/dr-pove", save, people, summaryFailed = false, review }: { call: Call; base?: string; save?: ReactNode; people?: PeopleCtx; summaryFailed?: boolean; review?: PatientReview | null }) {
    const s = callSummary(call);
    const sd = call.see_doctor ? SEE_DOCTOR[call.see_doctor] : null;
    return (
      <div className="max-w-3xl">
        <Link href={base} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Pove</Link>
        <h1 className="text-[28px] leading-tight font-bold">{s?.headline || (call.mode === "chat" ? "Your chat with Pove" : "Your call with Pove")}</h1>
        {sd && <p className={`mt-3 rounded-[var(--radius-md)] px-4 py-3 text-[16px] font-bold ${tone[sd.tone]}`}>{sd.label}{s?.see_doctor_reason ? <span className="mt-1 block text-[14.5px] font-medium">{s.see_doctor_reason}</span> : null}</p>}
        {save}
        {review && <div className="mt-4"><DoctorReview r={review} /></div>}
        {call.see_doctor !== "emergency" && (call.see_doctor === "soon" || call.see_doctor === "routine" || (s?.tests?.length ?? 0) > 0) && <TeamHelp urgent={call.see_doctor === "soon"} tests={(s?.tests?.length ?? 0) > 0} />}
        {!s ? (summaryMissing(call) ? <RetrySummary id={call.id} base={base} failed={summaryFailed} /> : <p className="mt-4 rounded-[var(--radius-lg)] bg-surface p-5 text-[15px] text-muted">Pove didn&apos;t hear anything from you on this call, so there&apos;s nothing to summarise. If your microphone wasn&apos;t working, call again: you can also tap the pencil to type.</p>) : (
          <div className="mt-4 flex flex-col gap-3">
            {(() => {
              const plan = planItems(s, call.see_doctor);
              const doneAfter = s.done_after ?? [];
              if (!plan.length && !doneAfter.length) return null;
              return (
                <section className="rounded-[var(--radius-lg)] bg-[#161B22] p-4 text-white">
                  <h2 className="text-[16px] font-semibold">Your plan</h2>
                  {plan.length > 0 && <ul className="mt-2 flex flex-col gap-1.5">{plan.map((p, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[15px]"><span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#F5C518]" /><span>{p.task}{p.person ? <span className="text-white/60"> · {p.person}</span> : null}<span className="ml-1.5 text-[12.5px] text-white/55">{p.when === "daily" ? "every day" : p.when === "today" ? "today" : "this week"}</span></span></li>
                  ))}</ul>}
                  {doneAfter.length > 0 && <ul className="mt-3 flex flex-col gap-1 border-t border-white/10 pt-3 text-[14px] text-white/80">{doneAfter.map((d) => <li key={d} className="flex gap-2"><Icon name="check" size={16} strokeWidth={2.4} className="mt-0.5 shrink-0 text-[#F5C518]" />{d}</li>)}</ul>}
                  {!save && <Link href="/account" className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F5C518] px-5 text-[14.5px] font-bold text-[#161B22]">Open my checklist</Link>}
                </section>
              );
            })()}
            {s.med_plan && <MedPlanCard mp={s.med_plan} guest={base === "/talk"} />}
            {people && (s.new_people?.length ?? 0) > 0 && <People callId={call.id} people={s.new_people!} ctx={people} />}
            <List title="What you told me" items={s.told_me} />
            <List title="What this may fit" items={s.may_be} />
            <List title="What you can do" items={s.can_do} />
            <List title="Go to hospital or call 112 if" items={s.warning_signs} />
            <List title="Tests a doctor may consider" items={s.tests ?? []} />
            <List title="Good things to ask a doctor" items={s.questions_for_doctor} />
          </div>
        )}
        <p className="mt-4 text-[12.5px] text-subtle">Pove is an AI. This is guidance, not a diagnosis, and it does not replace seeing a doctor. It never advises starting, stopping or changing a medicine. In an emergency call 112.</p>
        <Link href={base} className="mt-4 inline-flex min-h-[48px] items-center rounded-full border border-line-strong px-6 font-semibold">{call.mode === "chat" ? "Back to Pove" : "Call again"}</Link>
      </div>
    );
  }
