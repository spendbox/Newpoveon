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
  /** The game's colours: accent (buttons, header), deep (header gradient end), soft (page tint), on (text on soft). */
  theme: { accent: string; deep: string; soft: string; on: string };
}

export const GAMES: BrainGame[] = [
  { slug: "memory", name: "Memory Test", path: "/memory", tagline: "How many numbers and tiles can you hold in mind?", time: "5 min", icon: "mind", built: true, theme: { accent: "#6D4AE8", deep: "#4A2FB8", soft: "#F1EDFF", on: "#3B2596" } },
  { slug: "reaction", name: "Reaction Time", path: "/reaction", tagline: "How fast do you react? Tap the moment the box turns green.", time: "1 min", icon: "clock", built: true, theme: { accent: "#0B8C9C", deep: "#066570", soft: "#E2F5F7", on: "#054B54" } },
  { slug: "focus", name: "Focus Test", path: "/focus", tagline: "Can you ignore what the word says?", time: "3 min", icon: "target", built: true, theme: { accent: "#E09A00", deep: "#B37200", soft: "#FFF5DA", on: "#7A5200" } },
  { slug: "iq", name: "IQ Test", path: "/iq", tagline: "Pattern puzzles that get harder as you go.", time: "15-20 min", icon: "grid", built: true, theme: { accent: "#1F6FD6", deep: "#1450A3", soft: "#E8F1FF", on: "#123F80" } },
  { slug: "brain-age", name: "Brain Age", path: "/brain-age", tagline: "Memory, speed and focus in one score.", time: "5 min", icon: "chart", built: true, theme: { accent: "#16855F", deep: "#0F5E44", soft: "#E6F5EE", on: "#0D4D38" } },
];

export const isGameSlug = (s: unknown): s is GameSlug => typeof s === "string" && GAMES.some((g) => g.slug === s);
export const gameBySlug = (s: GameSlug) => GAMES.find((g) => g.slug === s)!;
