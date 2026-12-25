export const dynamic = "force-dynamic";
export const maxDuration = 300;
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CallLauncher } from "@/app/account/dr-pove/[id]/call-launcher";
import { CallSummary } from "@/app/account/dr-pove/[id]/summary-view";
import { SiteHeader } from "@/components/page-hero";
import { callOf, closeStaleCalls, isChat, voiceConfigured } from "@/lib/pove-call/server";
import { ChatScreen } from "@/components/pove-chat/chat-screen";
import { secondsLeft } from "@/lib/pove-call/util";
import { currentCaller, supabaseConfigured } from "@/lib/supabase/server";
import { SaveCare } from "../save-care";
import { reviewForCall } from "@/lib/doctors/reviews";

export const metadata: Metadata = { title: "Pove", robots: { index: false } };

/** A guest's call: the live call, then the written summary with "keep your care". */
export default async function GuestCallPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/");
  const { id } = await params;
  const u = await currentCaller().catch(() => null);
  if (!u) redirect("/#start");
  if (!u.is_anonymous) redirect(`/account/dr-pove/${id}`);
  let call = await callOf(u.id, id);
  if (!call) notFound();
  if (call.status === "active" && (await closeStaleCalls(u.id))) call = (await callOf(u.id, id)) ?? call;
  const failed = (await searchParams).sumerr === "1";
  const review = call.status === "ended" ? await reviewForCall(u.id, call.id).catch(() => null) : null;
  return (
    <main className="w-full bg-ground pb-16">
      <SiteHeader light />
      <div className="mx-auto w-full max-w-3xl px-5 md:px-8">
        {call.status === "ended" ? <CallSummary call={call} base="/talk" people="guest" summaryFailed={failed} review={review} save={<div className="mt-4"><SaveCare next={`/account/dr-pove/${call.id}`} compact /></div>} />
          : call.status === "pending" || call.status === "failed" ? (
            <div className="rounded-[28px] bg-surface-2 p-6">
              <h1 className="text-xl font-bold">This call hasn&apos;t started</h1>
              <Link href="/talk" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Back to Pove</Link>
            </div>
          ) : isChat(call) ? <ChatScreen id={call.id} initial={call.transcript} back="/talk" /> : <CallLauncher id={call.id} initial={call.transcript} secondsLeft={secondsLeft(call.started_at, call.minutes)} voice={voiceConfigured()} base="/talk" />}
      </div>
    </main>
  );
}
