import type { Metadata } from "next";
import { loadGame } from "@/lib/brain/page-data";
import { FocusGame } from "./focus-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Focus Test: can you ignore what the word says?",
  description: "A free 2-minute focus test with Pove, based on the classic Stroop colour-word task. Tap the colour of the ink, not the word. New words every time.",
  alternates: { canonical: "/focus" },
};

/** Focus Test (Stroop): free to play, no account needed. */
export default async function FocusPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <main className="w-full"><FocusGame {...await loadGame("focus", await searchParams)} /></main>;
}
