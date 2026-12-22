import type { Metadata } from "next";
import { confirmUnlock, gameSettings, isUnlocked, isUnlockReference, playHistory } from "@/lib/brain/server";
import type { PlayResult } from "@/lib/brain/types";
import { currentCaller } from "@/lib/supabase/server";
import { MemoryGame } from "./memory-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Memory Test: how good is your memory?",
  description: "A free 5-minute memory test with Pove: numbers forward, numbers backward and a tile pattern. New questions every time. Get your score and track your progress.",
  alternates: { canonical: "/memory" },
};

/** The Memory Test: free to play, no account needed. Coming back from paying shows the full latest result. */
export default async function MemoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const caller = await currentCaller().catch(() => null);
  if (isUnlockReference(sp.unlock)) await confirmUnlock(sp.unlock).catch(() => "pending");
  const [{ price }, open] = await Promise.all([
    gameSettings("memory").catch(() => ({ price: 0 })),
    isUnlocked(caller?.id ?? null, "memory").catch(() => false),
  ]);
  const plays = caller ? await playHistory(caller.id, "memory", open).catch(() => []) : [];
  const latest: PlayResult | null = typeof sp.unlock === "string" && plays[0] ? plays[0] : null;
  return (
    <main className="w-full">
      <MemoryGame
        initial={latest}
        price={price}
        guest={!caller || Boolean(caller.is_anonymous)}
        history={plays.map((p) => ({ score: p.score, at: p.createdAt }))}
      />
    </main>
  );
}
