import type { Metadata } from "next";
import { Pove } from "@/app/check/pove";
import { BundleOffer } from "@/components/brain/bundle-offer";
import { ScoreList } from "@/components/brain/score-list";
import { bundleOffer, confirmUnlock, hasBundle, isUnlockReference, latestScores } from "@/lib/brain/server";
import { currentCaller } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brain games: memory, reaction, focus, IQ and brain age",
  description: "Free brain games with Pove: a memory test, reaction time, a focus test, an IQ-style puzzle test and brain age. New questions every time, and your progress tracked.",
  alternates: { canonical: "/brain" },
};

/** All the brain games in one place, with your latest score in each. */
export default async function BrainHub({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const caller = await currentCaller().catch(() => null);
  const paid = isUnlockReference(sp.unlock) ? (await confirmUnlock(sp.unlock).catch(() => "pending")) === "paid" : false;
  const [scores, offer, owned] = await Promise.all([
    caller ? latestScores(caller.id).catch(() => []) : [],
    bundleOffer(),
    hasBundle(caller?.id ?? null).catch(() => false),
  ]);
  return (
    <main className="mx-auto w-full max-w-[720px] px-4 pt-4 pb-12">
      <header className="relative overflow-hidden rounded-[30px] bg-[radial-gradient(120%_100%_at_100%_0%,#1d7a62_0%,#0F3D32_60%,#0a2a23_100%)] p-6 text-white md:p-8">
        <span aria-hidden className="absolute -top-16 -right-12 size-56 rounded-full bg-white/[.06]" />
        <span aria-hidden className="absolute top-5 right-5 md:top-7 md:right-8"><Pove size={72} happy /></span>
        <p className="relative text-[13.5px] font-bold text-[#8FD3BF]">Brain games with Pove</p>
        <h1 className="relative mt-1.5 max-w-[11em] pr-20 font-display text-[34px] leading-[1.02] font-bold tracking-[-0.03em] md:text-[46px]">How sharp is your brain?</h1>
        <p className="relative mt-3 max-w-[26em] text-[15.5px] leading-relaxed text-white/80">Five quick games for memory, speed, focus and reasoning. New questions every time, and your progress tracked.</p>
        <p className="relative mt-4 flex flex-wrap gap-2">
          {["Free to play", "No account needed", "1 to 20 minutes"].map((c) => <span key={c} className="rounded-full bg-white/12 px-3 py-1 text-[12.5px] font-semibold">{c}</span>)}
        </p>
      </header>
      {paid && <p role="status" className="mt-4 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 text-[15px] font-semibold text-good-text">Thank you! Full results are now unlocked in all five games.</p>}
      {!paid && typeof sp.unlock === "string" && <p role="status" className="mt-4 rounded-[var(--radius-md)] bg-check-bg px-4 py-3 text-[14.5px] font-semibold text-check-text">We&rsquo;re still confirming your payment. It usually takes a minute: refresh this page shortly.</p>}
      <div className="mt-5"><ScoreList scores={scores} /></div>
      {offer && !owned && !paid && <BundleOffer price={offer.price} guest={!caller || Boolean(caller.is_anonymous)} />}
      {scores.length > 0 && <p className="mt-4 text-[14px] text-muted">Tap a game to play again and add to your progress chart.</p>}
      <p className="mt-8 text-center text-[12.5px] leading-snug text-subtle">Games for fun and tracking your own progress, not medical tests. Worried about your memory or thinking? Talk to a doctor.</p>
    </main>
  );
}
