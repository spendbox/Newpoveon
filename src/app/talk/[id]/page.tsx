export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CallLauncher } from "@/app/account/dr-pove/[id]/call-launcher";
import { CallSummary } from "@/app/account/dr-pove/[id]/summary-view";
import { SiteHeader } from "@/components/page-hero";
import { callOf, voiceConfigured } from "@/lib/pove-call/server";
import { secondsLeft } from "@/lib/pove-call/util";
import { currentCaller, supabaseConfigured } from "@/lib/supabase/server";
import { SaveCare } from "../save-care";

export const metadata: Metadata = { title: "Dr. Pove", robots: { index: false } };

/** A guest's call: the live call, then the written summary with "keep your care". */
export default async function GuestCallPage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigured()) redirect("/");
  const { id } = await params;
  const u = await currentCaller().catch(() => null);
  if (!u) redirect("/#start");
  if (!u.is_anonymous) redirect(`/account/dr-pove/${id}`);
  const call = await callOf(u.id, id);
  if (!call) notFound();
  return (
    <main className="w-full bg-ground pb-16">
      <SiteHeader light />
      <div className="mx-auto w-full max-w-3xl px-5 md:px-8">
        {call.status === "ended" ? <CallSummary call={call} base="/talk" people="guest" save={<div className="mt-4"><SaveCare next={`/account/dr-pove/${call.id}`} compact /></div>} />
          : call.status === "pending" || call.status === "failed" ? (
            <div className="rounded-[28px] bg-surface-2 p-6">
              <h1 className="text-xl font-bold">This call hasn&apos;t started</h1>
              <Link href="/talk" className="mt-4 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white">Back to Dr. Pove</Link>
            </div>
          ) : <CallLauncher id={call.id} initial={call.transcript} secondsLeft={secondsLeft(call.started_at, call.minutes)} voice={voiceConfigured()} base="/talk" />}
      </div>
    </main>
  );
}
