import type { Metadata } from "next";
import { loadGame } from "@/lib/brain/page-data";
import { MemoryGame } from "./memory-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Memory Test: how good is your memory?",
  description: "A free 5-minute memory test with Pove: numbers forward, numbers backward and a tile pattern. New questions every time. Get your score and track your progress.",
  alternates: { canonical: "/memory" },
};

/** The Memory Test: free to play, no account needed. Coming back from paying shows the full latest result. */
export default async function MemoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <main className="w-full"><MemoryGame {...await loadGame("memory", await searchParams)} /></main>;
}
