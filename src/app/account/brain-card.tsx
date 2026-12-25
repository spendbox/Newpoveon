import Link from "next/link";
import { ScoreList } from "@/components/brain/score-list";
import type { LatestScore } from "@/lib/brain/server";

/** Brain games on Home: your latest score in each, or the games to try. */
export function BrainCard({ scores }: { scores: LatestScore[] }) {
  return (
    <section className="mt-4 rounded-[var(--radius-xl)] border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 px-2 pt-1">
        <h2 className="text-[15.5px] font-bold">Brain games</h2>
        <Link href="/brain" className="text-[13px] font-semibold text-[#136f58]">See all</Link>
      </div>
      {scores.length
        ? <div className="mt-1"><ScoreList scores={scores} compact /></div>
        : <p className="px-2 pt-1 pb-2 text-[13.5px] text-muted">Test your memory, reaction speed, focus and reasoning with Pove. <Link href="/brain" className="font-semibold text-ink underline">Try one</Link></p>}
    </section>
  );
}
