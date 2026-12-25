import Link from "next/link";
import { Icon } from "@/components/icons";
import { GAMES } from "@/lib/brain/games";
import type { LatestScore } from "@/lib/brain/server";
import { TILE } from "./home-panels";

/** Brain games on Home: a small tile with your brain age (or how many games you've played). */
export function BrainCard({ scores }: { scores: LatestScore[] }) {
  const total = GAMES.filter((g) => g.built).length;
  const age = scores.find((s) => s.headline)?.headline?.value;
  const line = age ? `Brain age ${age}` : scores.length ? `${scores.length} of ${total} played` : "Memory, focus, speed";
  return (
    <Link href="/brain" className={`${TILE} bg-[#FFF4D6] !ring-[#161B22]/8`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#161B22] text-[#FFD166]"><Icon name="mind" size={22} strokeWidth={2.2} /></span>
      <span>
        <span className="block text-[15px] leading-tight font-bold">Brain games</span>
        <span className="mt-0.5 block text-[12.5px] text-muted">{line}</span>
      </span>
    </Link>
  );
}
