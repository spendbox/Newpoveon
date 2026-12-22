import "server-only";
import { currentCaller } from "@/lib/supabase/server";
import type { GameSlug } from "./games";
import { confirmUnlock, gameSettings, isUnlocked, isUnlockReference, playHistory } from "./server";
import type { PlayResult } from "./types";

type Search = Record<string, string | string[] | undefined>;

/** What a game page needs: past scores, the price, and (back from paying) the latest full result. */
export async function loadGame(game: GameSlug, sp: Search): Promise<{ initial: PlayResult | null; price: number; guest: boolean; history: { score: number; at: string }[] }> {
  const caller = await currentCaller().catch(() => null);
  if (isUnlockReference(sp.unlock)) await confirmUnlock(sp.unlock).catch(() => "pending");
  const [{ price }, open] = await Promise.all([
    gameSettings(game).catch(() => ({ price: 0 })),
    isUnlocked(caller?.id ?? null, game).catch(() => false),
  ]);
  const plays = caller ? await playHistory(caller.id, game, open).catch(() => []) : [];
  return {
    initial: typeof sp.unlock === "string" && plays[0] ? plays[0] : null,
    price,
    guest: !caller || Boolean(caller.is_anonymous),
    history: plays.map((p) => ({ score: p.score, at: p.createdAt })).reverse(),
  };
}
