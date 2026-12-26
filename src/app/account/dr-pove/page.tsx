export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { DeleteCall } from "./delete-calls";
import { aiConfigured, pricingFor, callsOf, closeStaleCalls, confirmTopup, creditOf, isTopupReference } from "@/lib/pove-call/server";
import { AddMinutes } from "./add-minutes";
import { PoveStart } from "./start-call";
import { startCallAction, startChatAction } from "./actions";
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
  const settings = await pricingFor(user.id); // their organisation's price, if they have one
  const { price, minutes, chatMinutes } = settings;
  const paid = price > 0; // calls use the person's minutes, bought with the slider
  // A call left open (the screen went off) is finished in the background, so its plan gets written.
  after(() => closeStaleCalls(user.id).then(() => undefined, () => undefined));
  const [calls, credit] = await Promise.all([callsOf(user.id).catch(() => []), creditOf(user.id).catch(() => 0)]);
  const on = aiConfigured();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account" className="mb-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />Home</Link>

      {typeof sp.err === "string" && <p role="alert" className="mb-4 rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">{sp.err}</p>}
      {added !== null && <p role="status" className="mb-4 flex items-center gap-2 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.6} />Added {Math.round(added / 60)} minutes. Thank you!</p>}

      <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-5">
        <PoveStart callAction={startCallAction} chatAction={startChatAction} on={on} credit={credit} price={price} chatMinutes={chatMinutes} freeMinutes={minutes} initial={sp.start === "call" || sp.start === "chat" ? sp.start : null} />

        <div className="mt-4 flex flex-col gap-4 lg:mt-0">
          {sp.need === "chat" && <p className="rounded-[var(--radius-md)] bg-act-bg px-4 py-3 font-semibold text-act-text">A chat uses {chatMinutes} minutes. Add minutes to start one.</p>}
          {paid && on && <AddMinutes price={price} need={sp.need === "1"} chatMinutes={chatMinutes} />}
        </div>
      </div>

      {calls.length > 0 && (
        <section className="mt-6 lg:mt-8" aria-labelledby="past">
          <h2 id="past" className="mb-2 text-lg font-semibold">Your past calls and chats</h2>
          <ul className="flex flex-col gap-2">
            {calls.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-1 rounded-[var(--radius-lg)] border border-line bg-surface pr-2">
                <Link href={`/account/dr-pove/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#136F58]"><Icon name={c.mode === "chat" ? "chat" : "phone"} size={16} strokeWidth={2.3} /></span>
                  <span className="min-w-0 flex-1"><b className="block truncate">{c.summary?.headline || (c.status === "ended" ? (c.mode === "chat" ? "Chat" : "Call") : c.status === "paid" ? "Paid, not started" : "In progress")}</b><span className="text-[12.5px] text-muted">{when.format(new Date(c.created_at))}{c.see_doctor ? ` · ${SEE_DOCTOR[c.see_doctor].label.split(":")[0]}` : ""}</span></span>
                  <Icon name="arrowRight" size={16} strokeWidth={2} />
                </Link>
                {c.status !== "active" && c.status !== "paid" && <DeleteCall id={c.id} label={c.summary?.headline || "this call"} />}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] text-muted">Deleting one removes what was said, its plan and checklist items, and what Pove learned from it.</p>
          {calls.some((c) => c.status === "ended") && <div className="mt-2"><DeleteCall id="all" label="all past calls" /></div>}
        </section>
      )}
    </div>
  );
}
