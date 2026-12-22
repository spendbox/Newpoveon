import type { Metadata } from "next";
import { loadGame } from "@/lib/brain/page-data";
import { BrainAgeGame } from "./brain-age-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brain Age Test: how old is your brain?",
  description: "A free 5-minute brain age game with Pove: speed, memory and focus in three short rounds. New questions every time. A game estimate, not a medical test.",
  alternates: { canonical: "/brain-age" },
};

/** Brain Age: free to play, no account needed. Coming back from paying shows the full latest result. */
export default async function BrainAgePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <main className="w-full"><BrainAgeGame {...await loadGame("brain-age", await searchParams)} /></main>;
}
