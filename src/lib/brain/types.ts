/** What the browser gets back for a play (shared by the server and the game screens). */
import type { GameSlug } from "./games";

export interface ResultPart { title: string; value: string; percentile?: number; typical: string }
export interface FullResult {
  percentile: number;
  basis: "estimate" | "players";
  players: number;
  basisText: string;
  parts: ResultPart[];
}
export interface PlayResult {
  id: string | null;
  game: GameSlug;
  score: number;
  band: string;
  /** A plain line shown free with the score, like "Your average reaction: 284 ms". */
  note?: string;
  /** A different big number for the card, like { value: 34, label: "Your brain age" }. */
  headline?: { value: number; label: string };
  createdAt: string;
  full: FullResult | null;
}
