import type { Metadata } from "next";
import { ScoreList } from "@/components/brain/score-list";
import { latestScores } from "@/lib/brain/server";
import { currentCaller } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brain games: memory, reaction, focus, IQ and brain age",
  description: "Free brain games with Pove: a memory test, reaction time, a focus test, an IQ-style puzzle test and brain age. New questions every time, and your progress tracked.",
  alternates: { canonical: "/brain" },
};

/** All the brain games in one place, with your latest score in each. */
export default async function BrainHub() {
  const caller = await currentCaller().catch(() => null);
  const scores = caller ? await latestScores(caller.id).catch(() => []) : [];
  return (
    <main className="mx-auto w-full max-w-[560px] px-4 pt-5 pb-12">
      <h1 className="text-[28px] leading-tight font-bold">Brain games</h1>
      <p className="mt-1 text-[16px] text-muted">Test your memory, speed, focus and reasoning with Pove. Free to play, with new questions every time.</p>
      <div className="mt-5"><ScoreList scores={scores} /></div>
      {scores.length > 0 && <p className="mt-4 text-[14px] text-muted">Tap a game to play again and add to your progress chart.</p>}
      <p className="mt-8 text-center text-[12.5px] leading-snug text-subtle">Games for fun and tracking your own progress, not medical tests. Worried about your memory or thinking? Talk to a doctor.</p>
    </main>
  );
}
