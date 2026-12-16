export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { callOf, confirmCallPayment, isCallReference, voiceConfigured } from "@/lib/pove-call/server";
import { secondsLeft } from "@/lib/pove-call/util";
import { CallSummary } from "./summary-view";
import { supabaseConfigured } from "@/lib/supabase/server";
import { getUser } from "../../data";
import { CallLauncher } from "./call-launcher";

export const metadata: Metadata = { title: "Dr. Pove", robots: { index: false } };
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
        <Link href="/account/dr-pove" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Back to Dr. Pove</Link>
      </div>
    );
  }

  if (call.status === "ended") return <CallSummary call={call} />;

  return <CallLauncher id={call.id} initial={call.transcript} secondsLeft={secondsLeft(call.started_at, call.minutes)} voice={voiceConfigured()} />;
}
