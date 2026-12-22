import type { Metadata } from "next";
import { loadGame } from "@/lib/brain/page-data";
import { ReactionGame } from "./reaction-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reaction Time Test: how fast are you?",
  description: "A free 1-minute reaction time test with Pove. Tap the moment the box turns green. See your time in milliseconds, compare with other adults and track your progress.",
  alternates: { canonical: "/reaction" },
};

/** Reaction Time: free to play, no account needed. */
export default async function ReactionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <main className="w-full"><ReactionGame {...await loadGame("reaction", await searchParams)} /></main>;
}
