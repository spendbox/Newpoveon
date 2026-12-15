export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { DeleteCall } from "./delete-calls";
import { aiConfigured, callSettings, callsOf, confirmTopup, creditOf, giveStarterMinutes, isTopupReference } from "@/lib/pove-call/server";
import { AddMinutes } from "./add-minutes";
import { minutesLeft, SEE_DOCTOR } from "@/lib/pove-call/util";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../data";
import { startCallAction } from "./actions";

export const metadata: Metadata = { title: "Talk to Dr Pove", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function DrPovePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const sp = await searchParams;
  const user = await getUser();
  // Back from paying for minutes: add them now (the webhook may beat us to it, which is fine).
  const added = typeof sp.topup === "string" && isTopupReference(sp.topup) ? await confirmTopup(sp.topup).then((r) => (r.status === "paid" ? r.seconds : null), () => null) : null;
  const settings = await callSettings();
  const { price, minutes } = settings;
  const paid = price > 0; // calls use the person's minutes, bought with the slider
  // First time here: the starter minutes, free (once).
  const starter = paid ? await giveStarterMinutes(user.id).catch(() => 0) : 0;
  const [calls, credit] = await Promise.all([callsOf(user.id).catch(() => []), creditOf(user.id).catch(() => 0)]);
  const on = aiConfigured();
  const left = minutesLeft(credit);
  const ready = !paid || credit >= 60;
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account" className="mb-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />Home</Link>

      {typeof sp.err === "string" && <p role="alert" className="mb-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}
      {added !== null && <p role="status" className="mb-4 flex items-center gap-2 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.6} />Added {Math.round(added / 60)} minutes. Thank you!</p>}

      <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-5">
        <section className="flex flex-col gap-[18px] rounded-[28px] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_60%,#136f58_130%)] p-[22px] text-white sm:p-7" aria-labelledby="dp">
          <div className="flex items-center gap-3.5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)] sm:h-20 sm:w-20"><Pove size={52} doctor /></span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold tracking-[.08em] text-white/70 uppercase">Talk to</p>
              <h1 id="dp" className="font-display text-[30px] leading-[1.05] font-extrabold">Dr Pove</h1>
              <p className="mt-0.5 text-[13.5px] text-white/75">Knows your health check. Remembers your calls.</p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 rounded-[20px] bg-white/10 px-[18px] py-4">
            <div>
              <p className="text-[13px] font-semibold text-white/75">{paid ? "Minutes left" : "Each call"}</p>
              <p className="mt-0.5 font-display text-[52px] leading-none font-extrabold tabular-nums">{paid ? left : minutes}{!paid && <span className="ml-1.5 text-[18px] font-bold text-white/75">min, free</span>}</p>
              {starter > 0 && <p className="mt-2 inline-flex whitespace-nowrap rounded-full bg-[#FFD166] px-2.5 py-0.5 text-[12px] font-bold text-ink">{starter} free minutes added</p>}
            </div>
            <p className="mb-1.5 max-w-[130px] text-right text-[13px] leading-snug text-white/75">A consultation usually takes 5 to 10 minutes</p>
          </div>

          <form action={startCallAction} className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-snug text-white/85"><input type="checkbox" name="agree" className="mt-0.5 h-5 w-5 shrink-0 accent-[#FFD166]" /><span>I understand Dr Pove is an AI, not for emergencies, and that calls help improve it.</span></label>
            {ready
              ? <SubmitButton disabled={!on} className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#FFD166] px-6 text-[17px] font-bold text-ink transition hover:bg-[#ffc94a] disabled:opacity-50"><Icon name="phone" size={20} strokeWidth={2.4} />Start the call</SubmitButton>
              : <a href="#add" className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#FFD166] px-6 text-[17px] font-bold text-ink"><Icon name="plus" size={20} strokeWidth={2.4} />Add minutes to start</a>}
            {!on && <p className="text-[13px] text-white/75">Dr Pove isn&apos;t switched on yet. Please check back soon.</p>}
          </form>
        </section>

        <div className="mt-4 flex flex-col gap-4 lg:mt-0">
          {paid && on && <AddMinutes price={price} need={sp.need === "1"} />}
          <details className="group rounded-[28px] border border-line bg-surface p-5 text-[14.5px] text-muted">
            <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ink">Please understand<span aria-hidden className="text-[20px] leading-none transition group-open:rotate-45">+</span></summary>
            <ul className="mt-2 list-disc pl-5">
              <li>Dr Pove is an AI doctor model, trained to take your history and give health guidance. It is not a human doctor and cannot examine you.</li>
              <li>It gives guidance, not a diagnosis. It never tells you to start, stop or change a medicine.</li>
              <li>In an emergency (chest pain, trouble breathing, fainting, stroke signs, heavy bleeding), don&apos;t call Dr Pove. Call 112 or go to the nearest hospital.</li>
              <li>Dr Pove reads your latest health check and your earlier calls with him, so his advice fits you.</li>
              <li>{paid ? "You only use the minutes you talk for. What's left stays for your next call." : `Each call is up to ${minutes} minutes.`} You can talk or type. Find a quiet place.</li>
              <li>Your call is saved as text. We use calls to keep improving Dr Pove, and our team may read them to check quality. Your name and contact details are never part of that.</li>
            </ul>
          </details>
        </div>
      </div>

      {calls.length > 0 && (
        <section className="mt-6 lg:mt-8" aria-labelledby="past">
          <h2 id="past" className="mb-2 text-lg font-semibold">Your past calls</h2>
          <ul className="flex flex-col gap-2">
            {calls.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-1 rounded-[var(--radius-lg)] border border-line bg-surface pr-2">
                <Link href={`/account/dr-pove/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                  <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? "Call" : c.status === "paid" ? "Paid, not started" : "In progress")}</b><span className="text-[13px] text-muted">{when.format(new Date(c.created_at))}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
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
