import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "@/config/site";
import { initializeTransaction, paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { randomToken } from "@/lib/tokens";
import { GAMES, gameBySlug, type GameSlug } from "./games";
import { ENGINES, SOURCES } from "./engines";
import { LIMIT_MIN, puzzles, viewOf, type PuzzleView } from "./iq";
import { band, percentileAmong } from "./norms";
import type { FullResult, PlayResult, ResultPart } from "./types";

/**
 * Brain games on the server: each play gets a signed random seed, the finished answers are replayed
 * and scored here (never trusted from the browser), and results are saved for the account or guest.
 * The full result is unlocked per game, for the price set in the admin (₦0 = free for everyone).
 */
const db = () => supabaseAdmin();
const key = () => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "dev").update("poveon-brain-v1").digest();
/** Enough plays to compare with real Poveon players instead of the published estimate. */
export const PLAYERS_NEEDED = 300;

/* ---------------------------------------------------------------- Settings */

export interface GameSettings { slug: GameSlug; active: boolean; price: number }

export async function gameSettings(slug: GameSlug): Promise<GameSettings> {
  const { data } = await db().from("brain_games").select("active, price_naira").eq("slug", slug).maybeSingle();
  return { slug, active: data ? data.active !== false : true, price: data?.price_naira ?? 0 };
}

export async function allGameSettings(): Promise<GameSettings[]> {
  const { data, error } = await db().from("brain_games").select("slug, active, price_naira");
  if (error) throw new Error("Brain games aren't set up yet. Run SQL 48 first.");
  return GAMES.map((g) => {
    const r = data?.find((x) => x.slug === g.slug);
    return { slug: g.slug, active: r ? r.active !== false : true, price: r?.price_naira ?? 0 };
  });
}

export async function saveGameSettings(slug: GameSlug, s: { active: boolean; price: number }) {
  const price = Math.round(s.price);
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) throw new Error("Enter a price between ₦0 and ₦1,000,000.");
  const { error } = await db().from("brain_games").upsert({ slug, active: s.active, price_naira: price, updated_at: new Date().toISOString() }, { onConflict: "slug" });
  if (error) throw new Error("Couldn't save. Has SQL 48 been run?");
}

/** The "unlock all five" bundle: off, or on at a price. Off until SQL 49 has been run. */
export interface BundleSettings { active: boolean; price: number; ready: boolean }

export async function bundleSettings(): Promise<BundleSettings> {
  const { data, error } = await db().from("brain_games").select("active, price_naira").eq("slug", "all").maybeSingle();
  if (error || !data) return { active: false, price: 2000, ready: false };
  return { active: data.active === true, price: data.price_naira ?? 0, ready: true };
}

/** The bundle as offered to players: only when it's on and has a price. */
export async function bundleOffer(): Promise<{ price: number } | null> {
  const b = await bundleSettings().catch(() => null);
  return b && b.active && b.price > 0 ? { price: b.price } : null;
}

export async function saveBundleSettings(s: { active: boolean; price: number }) {
  const price = Math.round(s.price);
  if (!Number.isFinite(price) || price < 100 || price > 1_000_000) throw new Error("Enter a bundle price between ₦100 and ₦1,000,000.");
  const { error } = await db().from("brain_games").upsert({ slug: "all", active: s.active, price_naira: price, updated_at: new Date().toISOString() }, { onConflict: "slug" });
  if (error) throw new Error("Couldn't save the bundle. Has SQL 49 been run?");
}

/* ---------------------------------------------------------------- Signed plays */

type PlayToken = { g: GameSlug; s: string; t: number };
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (body: string) => createHmac("sha256", key()).update(body).digest("base64url");

export function signPlay(p: PlayToken): string {
  const body = b64(JSON.stringify(p));
  return `${body}.${sign(body)}`;
}

export function readPlay(token: unknown): PlayToken | null {
  if (typeof token !== "string" || token.length > 400) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body)), got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as PlayToken;
    return typeof p.s === "string" && typeof p.t === "number" && typeof p.g === "string" ? p : null;
  } catch { return null; }
}

export async function startPlay(slug: GameSlug): Promise<{ token: string; seed: string }> {
  const g = gameBySlug(slug);
  if (!g.built) throw new Error("This game isn't ready yet.");
  const s = await gameSettings(slug).catch(() => ({ active: true }));
  if (!s.active) throw new Error("This game is switched off for now.");
  const seed = randomToken(12);
  return { token: signPlay({ g: slug, s: seed, t: Date.now() }), seed };
}

/**
 * The IQ Test's puzzles come from a seed the browser never sees (made from the play's seed with the
 * server's key), so the answers can't be worked out from the page.
 */
const engineSeed = (p: PlayToken) => (p.g === "iq" ? createHmac("sha256", key()).update(`iq|${p.s}`).digest("base64url") : p.s);

export function iqPuzzles(token: unknown): { puzzles: PuzzleView[]; limitMin: number } {
  const p = readPlay(token);
  if (!p || p.g !== "iq") throw new Error("This test couldn't be checked. Please start again.");
  if (Date.now() - p.t > 3 * 3600_000) throw new Error("This test has expired. Please start again.");
  return { puzzles: puzzles(engineSeed(p)).map(viewOf), limitMin: LIMIT_MIN };
}

/* ---------------------------------------------------------------- Results */

export type { FullResult, PlayResult, ResultPart };

/** Compare with real players once enough have played; otherwise keep the published estimate. */
async function comparePlayers(game: GameSlug, score: number, estimate: number): Promise<Pick<FullResult, "percentile" | "basis" | "players" | "basisText">> {
  const since = new Date(Date.now() - 365 * 864e5).toISOString();
  const { data, count } = await db().from("brain_plays").select("score", { count: "exact" }).eq("game", game).gte("created_at", since).order("created_at", { ascending: false }).limit(5000);
  const n = count ?? data?.length ?? 0;
  if (n >= PLAYERS_NEEDED && data?.length) {
    return { percentile: percentileAmong(score, data.map((r) => r.score)), basis: "players", players: n, basisText: `Compared with ${n.toLocaleString("en-NG")} plays on Poveon in the last year.` };
  }
  return { percentile: estimate, basis: "estimate", players: n, basisText: SOURCES[game] };
}

/** Check and score a finished play, then save it for the person (an account or a guest). */
export async function finishPlay(token: unknown, answers: unknown, userId: string | null): Promise<{ result: PlayResult; full: FullResult }> {
  const p = readPlay(token);
  if (!p) throw new Error("This play couldn't be checked. Please start again.");
  const elapsed = Date.now() - p.t;
  if (elapsed > 3 * 3600_000) throw new Error("This play took too long to finish. Please start again.");
  const engine = ENGINES[p.g];
  if (!engine) throw new Error("This game isn't ready yet.");
  const sc = engine(engineSeed(p), answers);
  if (!sc) throw new Error("Those answers don't match this test. Please start again.");
  if (elapsed < sc.minMs * 0.8) throw new Error("That was quicker than the test can be played. Please start again.");
  const cmp = await comparePlayers(p.g, sc.score, sc.percentile).catch(() => ({ percentile: sc.percentile, basis: "estimate" as const, players: 0, basisText: SOURCES[p.g] }));
  const full: FullResult = { ...cmp, parts: sc.parts };
  let id: string | null = null;
  let createdAt = new Date().toISOString();
  if (userId) {
    const { data, error } = await db().from("brain_plays").insert({
      user_id: userId, game: p.g, score: sc.score, percentile: full.percentile, seed: p.s, seconds: Math.round(elapsed / 1000),
      details: { parts: sc.parts, note: sc.note, headline: sc.headline, basis: full.basis, players: full.players, basisText: full.basisText, ...sc.details },
    }).select("id, created_at").single();
    if (error?.code === "23505") throw new Error("This play was already saved.");
    if (!error && data) { id = data.id; createdAt = data.created_at; }
    else if (error) console.error("[brain save]", error.message);
  }
  return { result: { id, game: p.g, score: sc.score, band: band(sc.score), note: sc.note, headline: sc.headline, createdAt, full: null }, full };
}

type PlayRow = { id: string; game: GameSlug; score: number; percentile: number | null; details: { parts?: FullResult["parts"]; note?: string; headline?: PlayResult["headline"]; basis?: FullResult["basis"]; players?: number; basisText?: string }; created_at: string };
const toResult = (r: PlayRow, open: boolean): PlayResult => ({
  id: r.id, game: r.game, score: r.score, band: band(r.score), note: r.details?.note, headline: r.details?.headline, createdAt: r.created_at,
  full: open ? { percentile: r.percentile ?? 50, basis: r.details?.basis ?? "estimate", players: r.details?.players ?? 0, basisText: r.details?.basisText ?? SOURCES[r.game], parts: r.details?.parts ?? [] } : null,
});

/** Someone's plays of a game, newest first. Full details only when unlocked. */
export async function playHistory(userId: string, game: GameSlug, open: boolean, limit = 30): Promise<PlayResult[]> {
  const { data, error } = await db().from("brain_plays").select("id, game, score, percentile, details, created_at").eq("user_id", userId).eq("game", game).order("created_at", { ascending: false }).limit(limit);
  if (error) return [];
  return (data as PlayRow[]).map((r) => toResult(r, open));
}

/** One play, with full details only if unlocked (and only for its owner). */
export async function playFor(userId: string, id: string): Promise<PlayResult | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db().from("brain_plays").select("id, game, score, percentile, details, created_at").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) return null;
  return toResult(data as PlayRow, await isUnlocked(userId, (data as PlayRow).game));
}

/* ---------------------------------------------------------------- Unlocking full results */

export async function isUnlocked(userId: string | null, game: GameSlug): Promise<boolean> {
  const s = await gameSettings(game).catch(() => ({ price: 0 }));
  if (s.price <= 0) return true;
  if (!userId) return false;
  const { data } = await db().from("brain_unlocks").select("id").eq("user_id", userId).in("game", [game, "all"]).eq("status", "paid").limit(1);
  return Boolean(data?.length);
}

/** Whether someone has bought the "unlock all five" bundle. */
export async function hasBundle(userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const { data } = await db().from("brain_unlocks").select("id").eq("user_id", userId).eq("game", "all").eq("status", "paid").limit(1);
  return Boolean(data?.length);
}

export const isUnlockReference = (r: unknown): r is string => typeof r === "string" && /^BG-[A-Za-z0-9_-]{6,40}$/.test(r);

/**
 * Starts a payment for one game's full results, or for all five (`bundle`). After paying, the person
 * comes back to `back` (the game they were playing, or the brain games page).
 */
export async function startUnlock(user: { id: string; email: string }, game: GameSlug, opts: { bundle?: boolean; back?: string } = {}): Promise<string> {
  const offer = opts.bundle ? await bundleOffer() : null;
  if (opts.bundle && !offer) throw new Error("The all-games bundle isn't available right now.");
  const price = offer ? offer.price : (await gameSettings(game)).price;
  if (price <= 0) throw new Error("Full results are free right now.");
  if (!paystackConfigured()) throw new Error("Payments aren't switched on yet. Please try again later.");
  if (!/\S+@\S+\.\S+/.test(user.email)) throw new Error("Please enter your email for the receipt.");
  const reference = `BG-${randomToken(9)}`;
  const amountKobo = price * 100;
  const row = { user_id: user.id, game: offer ? "all" : game, reference, amount_kobo: amountKobo, email: user.email.toLowerCase() };
  const { error } = await db().from("brain_unlocks").insert(row);
  if (error) throw new Error("Couldn't start the payment. Has SQL 48 been run?");
  const g = gameBySlug(game);
  const back = opts.back === "/brain" ? "/brain" : g.path;
  const tx = await initializeTransaction({
    email: user.email, amountKobo, reference, callbackUrl: `${site.siteUrl}${back}?unlock=${reference}`,
    metadata: { purpose: "brain_game", custom_fields: [{ display_name: "Product", variable_name: "product", value: offer ? "All brain games: full results" : `${g.name}: full results` }] },
  });
  return tx.authorization_url;
}

/** Mark an unlock paid once Paystack confirms it. Safe to run twice (webhook and return page). */
export async function confirmUnlock(reference: string): Promise<"paid" | "pending"> {
  if (!isUnlockReference(reference)) return "pending";
  const { data: u } = await db().from("brain_unlocks").select("id, amount_kobo, status").eq("reference", reference).maybeSingle();
  if (!u) return "pending";
  if (u.status === "paid") return "paid";
  const tx = await verifyTransaction(reference);
  if (tx.status !== "success" || tx.amount !== u.amount_kobo) return "pending";
  await db().from("brain_unlocks").update({ status: "paid", paid_at: tx.paid_at ?? new Date().toISOString() }).eq("id", u.id).eq("status", "pending");
  return "paid";
}

/* ---------------------------------------------------------------- Admin */

export interface GameStats { slug: GameSlug; plays: number; plays7: number; players: number; avg: number | null; unlocks: number; revenueNaira: number }

/** Bundle sales, for the admin. */
export async function bundleStats(): Promise<{ unlocks: number; revenueNaira: number }> {
  const { data } = await db().from("brain_unlocks").select("amount_kobo").eq("game", "all").eq("status", "paid").limit(20000);
  return { unlocks: data?.length ?? 0, revenueNaira: Math.round((data ?? []).reduce((a, p) => a + p.amount_kobo, 0) / 100) };
}

export async function brainStats(): Promise<GameStats[]> {
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ data: plays }, { data: paid }] = await Promise.all([
    db().from("brain_plays").select("game, user_id, score, created_at").order("created_at", { ascending: false }).limit(20000),
    db().from("brain_unlocks").select("game, amount_kobo").eq("status", "paid").limit(20000),
  ]);
  return GAMES.map((g) => {
    const mine = (plays ?? []).filter((p) => p.game === g.slug);
    const u = (paid ?? []).filter((p) => p.game === g.slug);
    return {
      slug: g.slug, plays: mine.length, plays7: mine.filter((p) => p.created_at >= week).length, players: new Set(mine.map((p) => p.user_id)).size,
      avg: mine.length ? Math.round(mine.reduce((a, p) => a + p.score, 0) / mine.length) : null,
      unlocks: u.length, revenueNaira: Math.round(u.reduce((a, p) => a + p.amount_kobo, 0) / 100),
    };
  });
}

/* ---------------------------------------------------------------- Latest scores (hub and dashboard) */

export interface LatestScore { game: GameSlug; score: number; headline: PlayResult["headline"]; at: string; plays: number; best: number }

/** Someone's latest score in each game they've played, with how many times and their best. */
export async function latestScores(userId: string): Promise<LatestScore[]> {
  const { data, error } = await db().from("brain_plays").select("game, score, details, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(500);
  if (error || !data) return [];
  const out: LatestScore[] = [];
  for (const g of GAMES) {
    const mine = data.filter((r) => r.game === g.slug);
    if (!mine.length) continue;
    const d = mine[0].details as { headline?: PlayResult["headline"] } | null;
    out.push({ game: g.slug, score: mine[0].score, headline: d?.headline, at: mine[0].created_at, plays: mine.length, best: Math.max(...mine.map((r) => r.score)) });
  }
  return out;
}
