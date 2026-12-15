export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { callOf, callSummary, creditOf, confirmCallPayment, isCallReference, voiceConfigured } from "@/lib/pove-call/server";
import { clockStart, planItems, resumeLeft, secondsLeft, SEE_DOCTOR } from "@/lib/pove-call/util";
import { ResumeCall } from "../resume-call";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { CallLauncher } from "./call-launcher";

export const metadata: Metadata = { title: "Dr Pove", robots: { index: false } };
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

export default async function CallPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const sp = await searchParams;
  const user = await getUser();
  if (typeof sp.paid === "string" && isCallReference(sp.paid)) await confirmCallPayment(sp.paid, "verify").catch(() => "pending");
  const call = await callOf(user.id, id);
  if (!call) notFound();

  if (call.status === "pending" || call.status === "failed") {
    return (
      <div className="max-w-xl rounded-[var(--radius-xl)] bg-surface-2 p-6">
        <h1 className="text-xl font-bold">We haven&apos;t received your payment yet</h1>
        <p className="mt-2 text-[15px] text-muted">If you just paid, wait a minute and refresh this page. If not, you can start again.</p>
        <Link href="/account/dr-pove" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Back to Dr Pove</Link>
      </div>
    );
  }

  if (call.status === "ended") {
    const s = callSummary(call);
    const sd = call.see_doctor ? SEE_DOCTOR[call.see_doctor] : null;
    const left = resumeLeft(call, undefined, call.credit ? await creditOf(user.id).catch(() => 0) : null);
    return (
      <div className="max-w-3xl">
        <Link href="/account/dr-pove" className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2} /> Dr Pove</Link>
        <h1 className="text-[28px] leading-tight font-bold">{s?.headline || "Your call with Dr Pove"}</h1>
        {sd && <p className={`mt-3 rounded-[var(--radius-md)] px-4 py-3 text-[16px] font-bold ${tone[sd.tone]}`}>{sd.label}{s?.see_doctor_reason ? <span className="mt-1 block text-[14.5px] font-medium">{s.see_doctor_reason}</span> : null}</p>}
        {left !== null && <ResumeCall id={call.id} left={left} credit={!!call.credit} className="mt-4" />}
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
                  <Link href="/account" className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F5C518] px-5 text-[14.5px] font-bold text-[#161B22]">Open my checklist</Link>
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
        <p className="mt-4 text-[12.5px] text-subtle">Dr Pove is an AI. This is guidance, not a diagnosis, and it does not replace seeing a doctor. It never advises starting, stopping or changing a medicine. In an emergency call 112.</p>
        {left === null && <Link href="/account/dr-pove" className="mt-4 inline-flex min-h-[48px] items-center rounded-full border border-line-strong px-6 font-semibold">Call again</Link>}
      </div>
    );
  }

  return <CallLauncher id={call.id} initial={call.transcript} secondsLeft={secondsLeft(clockStart(call.started_at, call.transcript), call.minutes)} voice={voiceConfigured()} />;
}
