import { gameBySlug, isGameSlug, type GameSlug } from "./games";

/**
 * Shared results: a link like /b/memory/112 (or /b/brain-age/34) shows a friend's score with a
 * "can you beat it?" button, and a picture for WhatsApp and other link previews. Only the game and
 * the number are in the link: no name, no answers, nothing else.
 */
export function parseShare(game: string, n: string): { game: GameSlug; n: number } | null {
  if (!isGameSlug(game) || !/^\d{2,3}$/.test(n)) return null;
  const v = Number(n);
  const [lo, hi] = game === "brain-age" ? [18, 90] : [55, 145];
  return v >= lo && v <= hi ? { game, n: v } : null;
}

export function shareWords(game: GameSlug, n: number): { before: string; big: string; after: string; ask: string; cta: string } {
  const g = gameBySlug(game);
  if (game === "brain-age") return { before: "My brain age is", big: String(n), after: "on Poveon", ask: "What's yours? Speed, memory and focus in 5 minutes.", cta: "Find my brain age" };
  return { before: `I scored`, big: String(n), after: `on the ${g.name}`, ask: `Can you beat it? ${g.tagline} Free, about ${g.time}.`, cta: "Beat my score" };
}
