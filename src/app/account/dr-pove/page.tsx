export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { DeleteCall } from "./delete-calls";
import { aiConfigured, callSettings, callsOf, confirmTopup, creditOf, isTopupReference } from "@/lib/pove-call/server";
import { CallTime } from "./call-time";
import { BLOCK_MINUTES, RESUME_DAYS, resumeLeft, SEE_DOCTOR, timeText } from "@/lib/pove-call/util";
import { minutesText, ResumeCall } from "./resume-call";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../data";
import { startCallAction } from "./actions";

export const metadata: Metadata = { title: "Talk to Dr Pove", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function DrPovePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const sp = await searchParams;
  const user = await getUser();
  // Back from paying for call time: add it now (the webhook may beat us to it, which is fine).
  const added = typeof sp.topup === "string" && isTopupReference(sp.topup) ? await confirmTopup(sp.topup).then((r) => (r.status === "paid" ? r.seconds : null), () => null) : null;
  const [{ price, minutes }, calls, credit] = await Promise.all([callSettings(), callsOf(user.id).catch(() => []), creditOf(user.id).catch(() => 0)]);
  const on = aiConfigured();
  const paid = price > 0; // calls use call time, topped up in blocks of 15 minutes
  const ready = !paid || credit >= 60;
  // The newest call, if it stopped early: carry it on (no new charge) instead of starting again.
  const last = calls[0];
  const lastLeft = last ? resumeLeft(last, undefined, last.credit ? credit : null) : null;
  return (
    <div className="max-w-3xl">
      <section className="overflow-hidden rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_60%,#136f58_130%)] p-6 text-white">
        <div className="flex items-center gap-4">
          <span className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)]"><Pove size={76} doctor /></span>
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">Talk to</p>
            <h1 className="font-display text-[30px] leading-tight font-bold">Dr Pove</h1>
            <p className="text-[15px] text-white/85">An AI doctor model, any time of day</p>
          </div>
        </div>
        <ul className="mt-5 flex flex-col gap-2 text-[15px]">
          {["You talk. Dr Pove asks the right questions, like an experienced medic would.", "Dr Pove already knows your health check, and what you talked about before, so you can ask about your results too.", "You get clear guidance, and are told if you should see a real doctor and how soon.", "You keep a written summary you can show your doctor."].map((t) => (
            <li key={t} className="flex items-start gap-2"><Icon name="check" size={18} strokeWidth={2.5} className="mt-0.5 shrink-0" />{t}</li>
          ))}
        </ul>
      </section>

      {typeof sp.err === "string" && <p role="alert" className="mt-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}

      {paid && on && <CallTime seconds={credit} price={price} added={added} need={sp.need === "1"} className="mt-5" />}
      {last && lastLeft !== null && on && <ResumeCall id={last.id} left={lastLeft} headline={last.summary?.headline} notStarted={last.status === "paid"} credit={!!last.credit} className="mt-5" />}

      <section className="mt-5 rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="start">
        <h2 id="start" className="text-xl font-semibold">{lastLeft !== null ? "Or start a new call" : paid ? "Start a call" : "Start a free call"}</h2>
        <p className="mt-1 text-[14.5px] text-muted">{paid
          ? `₦${price.toLocaleString("en-NG")} for every ${BLOCK_MINUTES} minutes, from your call time. You only use what you talk for. You can also pick up a call where you stopped, within ${RESUME_DAYS} days.`
          : `Each call is ${minutes} minutes. If you stop early, the time left is kept: carry on the same call later, free, within ${RESUME_DAYS} days.`} You can talk or type. Find a quiet place.</p>
        <div className="mt-3 rounded-[var(--radius-md)] bg-surface-2 p-4 text-[14.5px] text-muted">
          <p><b className="text-ink">Please understand:</b></p>
          <ul className="mt-1 list-disc pl-5">
            <li>Dr Pove is an AI doctor model, trained to take your history and give health guidance. It is not a human doctor and cannot examine you.</li>
            <li>It gives guidance, not a diagnosis. It never tells you to start, stop or change a medicine.</li>
            <li>In an emergency (chest pain, trouble breathing, fainting, stroke signs, heavy bleeding), don&apos;t call Dr Pove. Call 112 or go to the nearest hospital.</li>
            <li>Dr Pove reads your latest health check and your earlier calls with him, so his advice fits you.</li>
            <li>Your call is saved as text. We use calls to keep improving Dr Pove, and our team may read them to check quality. Your name and contact details are never part of that.</li>
          </ul>
        </div>
        <form action={startCallAction} className="mt-4 flex flex-col gap-3">
          <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug"><input type="checkbox" name="agree" className="mt-0.5 h-5 w-5 shrink-0" /><span>I understand Dr Pove is an AI and is not for emergencies, and that calls are used to keep improving it.</span></label>
          {ready
            ? <SubmitButton disabled={!on} className="flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[17px] font-semibold text-white disabled:opacity-50"><Icon name="phone" size={20} strokeWidth={2.2} />Start the call{paid ? <span className="font-medium text-white/70"> · {timeText(credit)}</span> : null}</SubmitButton>
            : <a href="#time" className="flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[17px] font-semibold text-white"><Icon name="phone" size={20} strokeWidth={2.2} />Add call time to start</a>}
          {!on && <p className="text-[13.5px] text-muted">Dr Pove isn&apos;t switched on yet. Please check back soon.</p>}
        </form>
      </section>

      {calls.length > 0 && (
        <section className="mt-6" aria-labelledby="past">
          <h2 id="past" className="mb-2 text-lg font-semibold">Your past calls</h2>
          <ul className="flex flex-col gap-2">
            {calls.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-1 rounded-[var(--radius-lg)] border border-line bg-surface pr-2">
                <Link href={`/account/dr-pove/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                  <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? "Call" : c.status === "paid" ? "Paid, not started" : "In progress")}</b><span className="text-[13px] text-muted">{when.format(new Date(c.created_at))}{!c.credit && c.status !== "paid" && resumeLeft(c) !== null ? ` · ${minutesText(resumeLeft(c)!)} left` : ""}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
                  <Icon name="arrowRight" size={16} strokeWidth={2} />
                </Link>
                {c.status !== "active" && c.status !== "paid" && <DeleteCall id={c.id} label={c.summary?.headline || "this call"} />}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-muted">Deleting a call wipes everything tied to it: what was said, the summary, the checklist items and everyday cards it added, and what Dr Pove learned from it. Changes you agreed to your health check answers stay; you can change those in the check.</p>
          {calls.some((c) => c.status === "ended") && <div className="mt-2"><DeleteCall id="all" label="all past calls" /></div>}
        </section>
      )}
    </div>
  );
}
