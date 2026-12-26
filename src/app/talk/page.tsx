export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PoveStart } from "@/app/account/dr-pove/start-call";
import { Icon } from "@/components/icons";
import { MinutesPicker } from "@/components/landing/minutes-picker";
import { SiteHeader } from "@/components/page-hero";
import { aiConfigured, pricingFor, callsOf, confirmTopup, creditOf, isTopupReference } from "@/lib/pove-call/server";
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
  const [{ price, chatMinutes }, calls, credit] = await Promise.all([pricingFor(u.id), callsOf(u.id).catch(() => []), creditOf(u.id).catch(() => 0)]);
  const on = aiConfigured();
  const ready = credit >= 60;
  return (
    <main className="w-full bg-ground pb-16">
      <SiteHeader light />
      <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
        {typeof sp.err === "string" && <p role="alert" className="mb-4 rounded-2xl bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}
        {added !== null && <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-good-bg px-4 py-3 font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.6} />Paid. {Math.round(added / 60)} minutes added. Pove is ready.</p>}
        {topup && added === null && <p role="status" className="mb-4 rounded-2xl bg-surface-2 px-4 py-3 font-semibold">We haven&apos;t received your payment yet. If you just paid, wait a moment and refresh this page.</p>}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <PoveStart callAction={startGuestCallAction} chatAction={startGuestChatAction} guest on={on} credit={credit} price={price} chatMinutes={chatMinutes} />

          <div className="flex flex-col gap-4">
            <div id="add" className="scroll-mt-20">
              {sp.need === "chat" && <p className="mb-2 font-semibold text-act-text">A chat uses {chatMinutes} minutes. Add minutes to start one.</p>}
              {!ready && sp.need === "1" && <p className="mb-2 font-semibold text-act-text">You&apos;ve used your minutes. Add more to keep talking.</p>}
              <MinutesPicker price={price} signedIn={false} id="add" cta={ready ? "Pay for more minutes" : "Pay and talk to Pove"} chatMinutes={chatMinutes} />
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
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name={c.mode === "chat" ? "chat" : "phone"} size={16} strokeWidth={2.3} /></span>
                    <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? (c.mode === "chat" ? "Chat" : "Call") : c.status === "paid" ? "Not started" : "In progress")}</b><span className="text-[12.5px] text-muted">{when.format(new Date(c.created_at))}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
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
