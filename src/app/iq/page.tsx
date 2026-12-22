import type { Metadata } from "next";
import { loadGame } from "@/lib/brain/page-data";
import { IQGame } from "./iq-game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "IQ Test: free pattern puzzle test",
  description: "A free IQ-style pattern puzzle test with Pove: 20 puzzles that get harder, new puzzles every time. Get your score and track your progress. Not an official IQ assessment.",
  alternates: { canonical: "/iq" },
};

/** The IQ Test: free to play, no account needed. Coming back from paying shows the full latest result. */
export default async function IQPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <main className="w-full"><IQGame {...await loadGame("iq", await searchParams)} /></main>;
}
