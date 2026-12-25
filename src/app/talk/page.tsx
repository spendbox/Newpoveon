export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pove } from "@/app/check/pove";
import { StartCall } from "@/app/account/dr-pove/start-call";
import { Icon } from "@/components/icons";
import { MinutesPicker } from "@/components/landing/minutes-picker";
import { SiteHeader } from "@/components/page-hero";
import { aiConfigured, callSettings, callsOf, confirmTopup, creditOf, isTopupReference } from "@/lib/pove-call/server";
import { SEE_DOCTOR } from "@/lib/pove-call/util";
import { currentCaller, supabaseConfigured } from "@/lib/supabase/server";
import { startGuestCallAction, startGuestChatAction } from "./actions";
import { SaveCare } from "./save-care";

export const metadata: Metadata = { title: "Talk to Pove", robots: { index: false } };
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Pove for someone without an account: minutes left, start a call, past calls, and "keep your care". */
export default async function TalkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/");
  const sp = await searchParams;
  const topup = typeof sp.topup === "string" && isTopupReference(sp.topup) ? sp.topup : null;
  const u = await currentCaller().catch(() => null);
  if (!u) redirect("/#start");
  if (!u.is_anonymous) redirect(`/account/dr-pove${topup ? `?topup=${topup}` : ""}`);
  // Back from Paystack: add the minutes now (the webhook may beat us to it, which is fine).
  const added = topup ? await confirmTopup(topup).then((r) => (r.status === "paid" ? r.seconds : null), () => null) : null;
  const [{ price, chatMinutes }, calls, credit] = await Promise.all([callSettings(), callsOf(u.id).catch(() => []), creditOf(u.id).catch(() => 0)]);
  const on = aiConfigured();
  const mins = Math.floor(credit / 60), secs = credit % 60;
  const ready = credit >= 60;
  const chatCost = price === 0 ? 0 : chatMinutes * 60;
  const canChat = credit >= chatCost;
  const chatNote = chatCost ? `A chat uses ${chatMinutes} minute${chatMinutes === 1 ? "" : "s"}, however long it takes` : "Type instead of talking";
  return (
    <main className="w-full bg-ground pb-16">
      <SiteHeader light />
      <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
        {typeof sp.err === "string" && <p role="alert" className="mb-4 rounded-2xl bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}
        {added !== null && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-good-bg px-4 py-3 font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.6} />Paid. {Math.round(added / 60)} minutes added. Pove is ready.</p>}
        {topup && added === null && <p role="status" className="mb-4 rounded-2xl bg-surface-2 px-4 py-3 font-semibold">We haven&apos;t received your payment yet. If you just paid, wait a moment and refresh this page.</p>}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <section className="flex flex-col gap-[18px] rounded-[28px] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_60%,#136f58_130%)] p-[22px] text-white sm:p-7" aria-labelledby="dp">
            <div className="flex items-center gap-3.5">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)] sm:h-20 sm:w-20"><Pove size={52} doctor /></span>
              <div className="min-w-0">
                <p className="text-[12px] font-bold tracking-[.08em] text-white/70 uppercase">Talk to</p>
                <h1 id="dp" className="font-display text-[30px] leading-[1.05] font-extrabold">Pove</h1>
                <p className="mt-0.5 text-[13.5px] text-white/75">Your AI health assistant. Call or chat.</p>
              </div>
            </div>
            <div className="flex items-end justify-between gap-3 rounded-[20px] bg-white/10 px-[18px] py-4">
              <div>
                <p className="text-[13px] font-semibold text-white/75">Time left</p>
                <p className="mt-0.5 flex items-baseline gap-1 font-display leading-none font-extrabold tabular-nums" aria-label={`${mins} minutes ${secs} seconds left`}>
                  <span className="text-[46px]">{mins}</span><span className="mr-2 text-[17px] font-bold text-white/75">min</span>
                  <span className="text-[46px]">{String(secs).padStart(2, "0")}</span><span className="text-[17px] font-bold text-white/75">sec</span>
                </p>
              </div>
              <p className="mb-1.5 max-w-[130px] text-right text-[13px] leading-snug text-white/75">A consultation usually takes 5 to 10 minutes</p>
            </div>
            {ready && <StartCall disabled={!on} action={startGuestCallAction} guest />}
            {canChat && <StartCall disabled={!on} action={startGuestChatAction} guest chat note={chatNote} />}
            {!ready && !canChat && <a href="#add" className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#FFD166] px-6 text-[17px] font-bold text-ink"><Icon name="plus" size={20} strokeWidth={2.4} />Add minutes to start</a>}
            {!on && <p className="text-[13px] text-white/75">Pove isn&apos;t switched on yet. Please check back soon.</p>}
            <p className="text-[12.5px] text-white/65">Pove is an AI health assistant, not a human doctor. Not for emergencies: call 112.</p>
          </section>

          <div className="flex flex-col gap-4">
            <div id="add" className="scroll-mt-20">
              {sp.need === "chat" && <p className="mb-2 font-semibold text-act-text">A chat uses {chatMinutes} minutes. Add minutes to start one.</p>}
              {!ready && sp.need === "1" && <p className="mb-2 font-semibold text-act-text">You&apos;ve used your minutes. Add more to keep talking.</p>}
              <MinutesPicker price={price} signedIn={false} id="add" cta={ready ? "Pay for more minutes" : "Pay and talk to Pove"} />
            </div>
          </div>
        </div>

        <SaveCare next={calls[0] ? `/account/dr-pove/${calls[0].id}` : "/account/dr-pove"} />

        {calls.length > 0 && (
          <section className="mt-6" aria-labelledby="past">
            <h2 id="past" className="mb-2 text-lg font-semibold">Your calls and chats</h2>
            <ul className="flex flex-col gap-2">
              {calls.map((c) => (
                <li key={c.id}>
                  <Link href={`/talk/${c.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
                    <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? (c.mode === "chat" ? "Chat" : "Call") : c.status === "paid" ? "Not started" : "In progress")}</b><span className="text-[13px] text-muted">{when.format(new Date(c.created_at))}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
                    <Icon name="arrowRight" size={16} strokeWidth={2} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
