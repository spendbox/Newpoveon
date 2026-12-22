import type { IconName } from "@/components/icons";

/**
 * Poveon's brain games. Each has its own public page (playable without an account) and is free to
 * play; the full result (percentile, breakdown, progress chart) can be unlocked for the price set in
 * Admin → Brain games. `built` marks the ones that are ready; the rest are listed as coming soon.
 */
export type GameSlug = "memory" | "reaction" | "focus" | "iq" | "brain-age";

export interface BrainGame {
  slug: GameSlug;
  name: string;
  path: string;
  tagline: string;
  time: string;
  icon: IconName;
  built: boolean;
}

export const GAMES: BrainGame[] = [
  { slug: "memory", name: "Memory Test", path: "/memory", tagline: "How many numbers and tiles can you hold in mind?", time: "5 min", icon: "mind", built: true },
  { slug: "reaction", name: "Reaction Time", path: "/reaction", tagline: "How fast do you react? Tap the moment the box turns green.", time: "1 min", icon: "clock", built: true },
  { slug: "focus", name: "Focus Test", path: "/focus", tagline: "Can you ignore what the word says?", time: "3 min", icon: "target", built: true },
  { slug: "iq", name: "IQ Test", path: "/iq", tagline: "Pattern puzzles that get harder as you go.", time: "15-20 min", icon: "grid", built: false },
  { slug: "brain-age", name: "Brain Age", path: "/brain-age", tagline: "Memory, speed and focus in one score.", time: "6 min", icon: "chart", built: false },
];

export const isGameSlug = (s: unknown): s is GameSlug => typeof s === "string" && GAMES.some((g) => g.slug === s);
export const gameBySlug = (s: GameSlug) => GAMES.find((g) => g.slug === s)!;
