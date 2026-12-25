export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { DeleteCall } from "./delete-calls";
import { aiConfigured, callSettings, callsOf, closeStaleCalls, confirmTopup, creditOf, isTopupReference } from "@/lib/pove-call/server";
import { AddMinutes } from "./add-minutes";
import { StartCall } from "./start-call";
import { startChatAction } from "./actions";
import { SEE_DOCTOR } from "@/lib/pove-call/util";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../data";

export const metadata: Metadata = { title: "Talk to Pove", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function DrPovePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const sp = await searchParams;
  const user = await getUser();
  // Back from paying for minutes: add them now (the webhook may beat us to it, which is fine).
  const added = typeof sp.topup === "string" && isTopupReference(sp.topup) ? await confirmTopup(sp.topup).then((r) => (r.status === "paid" ? r.seconds : null), () => null) : null;
  const settings = await callSettings();
  const { price, minutes, chatMinutes } = settings;
  const paid = price > 0; // calls use the person's minutes, bought with the slider
  // A call left open (the screen went off) is finished in the background, so its plan gets written.
  after(() => closeStaleCalls(user.id).then(() => undefined, () => undefined));
  const [calls, credit] = await Promise.all([callsOf(user.id).catch(() => []), creditOf(user.id).catch(() => 0)]);
  const on = aiConfigured();
  const mins = Math.floor(credit / 60), secs = credit % 60;
  const ready = !paid || credit >= 60;
  const chatCost = paid ? chatMinutes * 60 : 0;
  const canChat = credit >= chatCost;
  const chatNote = chatCost ? `A chat uses ${chatMinutes} minute${chatMinutes === 1 ? "" : "s"}, however long it takes` : "Type instead of talking";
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
              <h1 id="dp" className="font-display text-[30px] leading-[1.05] font-extrabold">Pove</h1>
              <p className="mt-0.5 text-[13.5px] text-white/75">Knows your health check. Remembers your calls.</p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 rounded-[20px] bg-white/10 px-[18px] py-4">
            <div>
              <p className="text-[13px] font-semibold text-white/75">{paid ? "Time left" : "Each call"}</p>
              {paid ? (
                <p className="mt-0.5 flex items-baseline gap-1 font-display leading-none font-extrabold tabular-nums" aria-label={`${mins} minutes ${secs} seconds left`}>
                  <span className="text-[46px]">{mins}</span><span className="mr-2 text-[17px] font-bold text-white/75">min</span>
                  <span className="text-[46px]">{String(secs).padStart(2, "0")}</span><span className="text-[17px] font-bold text-white/75">sec</span>
                </p>
              ) : <p className="mt-0.5 font-display text-[52px] leading-none font-extrabold tabular-nums">{minutes}<span className="ml-1.5 text-[18px] font-bold text-white/75">min, free</span></p>}
            </div>
            <p className="mb-1.5 max-w-[130px] text-right text-[13px] leading-snug text-white/75">A consultation usually takes 5 to 10 minutes</p>
          </div>

          <div className="flex flex-col gap-3">
            {ready && <StartCall disabled={!on} />}
            {canChat && <StartCall disabled={!on} action={startChatAction} chat note={chatNote} />}
            {!ready && !canChat && <a href="#add" className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#FFD166] px-6 text-[17px] font-bold text-ink"><Icon name="plus" size={20} strokeWidth={2.4} />Add minutes to start</a>}
            {!on && <p className="text-[13px] text-white/75">Pove isn&apos;t switched on yet. Please check back soon.</p>}
          </div>
        </section>

        <div className="mt-4 flex flex-col gap-4 lg:mt-0">
          {sp.need === "chat" && <p className="rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">A chat uses {chatMinutes} minutes. Add minutes to start one.</p>}
          {paid && on && <AddMinutes price={price} need={sp.need === "1"} />}
          {!paid && <p className="rounded-[28px] border border-line bg-surface p-5 text-[14.5px] text-muted">Each call is up to {minutes} minutes. You can talk or type. Find a quiet place.</p>}
        </div>
      </div>

      {calls.length > 0 && (
        <section className="mt-6 lg:mt-8" aria-labelledby="past">
          <h2 id="past" className="mb-2 text-lg font-semibold">Your past calls and chats</h2>
          <ul className="flex flex-col gap-2">
            {calls.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-1 rounded-[var(--radius-lg)] border border-line bg-surface pr-2">
                <Link href={`/account/dr-pove/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                  <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? (c.mode === "chat" ? "Chat" : "Call") : c.status === "paid" ? "Paid, not started" : "In progress")}</b><span className="text-[13px] text-muted">{when.format(new Date(c.created_at))}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
                  <Icon name="arrowRight" size={16} strokeWidth={2} />
                </Link>
                {c.status !== "active" && c.status !== "paid" && <DeleteCall id={c.id} label={c.summary?.headline || "this call"} />}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-muted">Deleting a call wipes everything tied to it: what was said, the summary, the checklist items and everyday cards it added, and what Pove learned from it. Changes you agreed to your health check answers stay; you can change those in the check.</p>
          {calls.some((c) => c.status === "ended") && <div className="mt-2"><DeleteCall id="all" label="all past calls" /></div>}
        </section>
      )}
    </div>
  );
}
