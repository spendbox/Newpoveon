export const dynamic = "force-dynamic";
// Ending a call left open, or writing a summary again, can take a minute or two.
export const maxDuration = 300;
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { callOf, callSummary, closeStaleCalls, confirmCallPayment, isCallReference, isChat, voiceConfigured } from "@/lib/pove-call/server";
import { ChatScreen } from "@/components/pove-chat/chat-screen";
import { secondsLeft } from "@/lib/pove-call/util";
import { CallSummary } from "./summary-view";
import { reviewForCall } from "@/lib/doctors/reviews";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { CallLauncher } from "./call-launcher";
import { myFamilies } from "@/lib/families/server";
import { listMembers } from "@/lib/family/server";

export const metadata: Metadata = { title: "Pove", robots: { index: false } };
export default async function CallPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!supabaseConfigured()) redirect("/account");
  const { id } = await params;
  const sp = await searchParams;
  const user = await getUser();
  if (typeof sp.paid === "string" && isCallReference(sp.paid)) await confirmCallPayment(sp.paid, "verify").catch(() => "pending");
  let call = await callOf(user.id, id);
  if (!call) notFound();
  // Left open (the screen went off, the tab was closed) and its time is up: finish it and write the plan.
  if (call.status === "active" && (await closeStaleCalls(user.id))) call = (await callOf(user.id, id)) ?? call;

  if (call.status === "pending" || call.status === "failed") {
    return (
      <div className="max-w-xl rounded-[var(--radius-xl)] bg-surface-2 p-6">
        <h1 className="text-xl font-bold">We haven&apos;t received your payment yet</h1>
        <p className="mt-2 text-[15px] text-muted">If you just paid, wait a minute and refresh this page. If not, you can start again.</p>
        <Link href="/account/dr-pove" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Back to Pove</Link>
      </div>
    );
  }

  if (call.status === "ended") {
    // People the call was about: the card needs the families they could go in, and who's already saved.
    const asked = callSummary(call)?.new_people?.length ? await Promise.all([myFamilies(user.id).catch(() => []), listMembers(user.id).catch(() => [])]) : null;
    const pi = Number(sp.person), perr = typeof sp.perr === "string" ? sp.perr.slice(0, 160) : "";
    const people = asked ? { families: asked[0].map((f) => ({ id: f.id, name: f.name })), memberNames: asked[1].map((m) => m.name), ...(perr && Number.isInteger(pi) ? { error: { index: pi, message: perr } } : {}) } : undefined;
    const review = await reviewForCall(user.id, call.id).catch(() => null);
    return <CallSummary call={call} people={people} summaryFailed={sp.sumerr === "1"} review={review} />;
  }

  if (isChat(call)) return <ChatScreen id={call.id} initial={call.transcript} />;
  return <CallLauncher id={call.id} initial={call.transcript} secondsLeft={secondsLeft(call.started_at, call.minutes)} voice={voiceConfigured()} />;
}
