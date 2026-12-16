import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { callSummary, type Call } from "@/lib/pove-call/server";
import { planItems, SEE_DOCTOR } from "@/lib/pove-call/util";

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

/**
 * The written summary after a call: the plan, what was said and what to do. `base` is where the call
 * pages live (/talk for a guest); `save` is shown under the headline (a guest's "keep your care" card).
 */
export function CallSummary({ call, base = "/account/dr-pove", save }: { call: Call; base?: string; save?: ReactNode }) {
    const s = callSummary(call);
    const sd = call.see_doctor ? SEE_DOCTOR[call.see_doctor] : null;
    return (
      <div className="max-w-3xl">
        <Link href={base} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Dr. Pove</Link>
        <h1 className="text-[28px] leading-tight font-bold">{s?.headline || "Your call with Dr. Pove"}</h1>
        {sd && <p className={`mt-3 rounded-[var(--radius-md)] px-4 py-3 text-[16px] font-bold ${tone[sd.tone]}`}>{sd.label}{s?.see_doctor_reason ? <span className="mt-1 block text-[14.5px] font-medium">{s.see_doctor_reason}</span> : null}</p>}
        {save}
        {call.see_doctor !== "emergency" && (call.see_doctor === "soon" || call.see_doctor === "routine" || (s?.tests?.length ?? 0) > 0) && <TeamHelp urgent={call.see_doctor === "soon"} tests={(s?.tests?.length ?? 0) > 0} />}
        {!s ? <p className="mt-4 rounded-[var(--radius-lg)] bg-surface p-5 text-[15px] text-muted">The call was too short to write a summary.</p> : (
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
            <List title="What you told me" items={s.told_me} />
            <List title="What this may fit" items={s.may_be} />
            <List title="What you can do" items={s.can_do} />
            <List title="Go to hospital or call 112 if" items={s.warning_signs} />
            <List title="Tests a doctor may consider" items={s.tests ?? []} />
            <List title="Good things to ask a doctor" items={s.questions_for_doctor} />
          </div>
        )}
        <p className="mt-4 text-[12.5px] text-subtle">Dr. Pove is an AI. This is guidance, not a diagnosis, and it does not replace seeing a doctor. It never advises starting, stopping or changing a medicine. In an emergency call 112.</p>
        <Link href={base} className="mt-4 inline-flex min-h-[48px] items-center rounded-full border border-line-strong px-6 font-semibold">Call again</Link>
      </div>
    );
  }
