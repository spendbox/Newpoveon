import "server-only";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { CHALLENGES } from "./index";
import type { Challenge } from "./types";

/** The fields an admin can reword. Everything else stays as written in the code. */
export const TEXT_FIELDS = ["title", "intro"] as const;
export const LIST_FIELDS = ["first", "understand", "urgent", "save", "tell"] as const;
export type Edits = Partial<Pick<Challenge, (typeof TEXT_FIELDS)[number] | (typeof LIST_FIELDS)[number]>>;
export type ReviewStatus = "draft" | "approved" | "changes";
export interface Review { slug: string; status: ReviewStatus; reviewer: string | null; notes: string | null; edits: Edits; hidden: boolean; reviewed_at: string | null; updated_at?: string }

/** Admin decisions, by card. Empty if SQL 28 hasn't been run yet, so the default cards still show. */
export async function loadReviews(): Promise<Map<string, Review>> {
  if (!supabaseConfigured()) return new Map();
  const { data, error } = await supabaseAdmin().from("challenge_reviews").select("slug, status, reviewer, notes, edits, hidden, reviewed_at, updated_at");
  if (error || !data) return new Map();
  return new Map((data as Review[]).map((r) => [r.slug, r]));
}

/** A card with the admin's wording in place of the default, and its review state. */
export function withReview(c: Challenge, r?: Review): Challenge {
  if (!r) return c;
  const e = r.edits ?? {};
  const out: Challenge = { ...c, reviewed: r.status === "approved" };
  for (const k of TEXT_FIELDS) if (typeof e[k] === "string" && e[k]) out[k] = e[k] as string;
  for (const k of LIST_FIELDS) { const v = e[k]; if (Array.isArray(v) && v.length) (out as unknown as Record<string, string[]>)[k] = v; }
  return out;
}

/** The cards people see: edited wording applied, hidden cards left out. */
export async function liveChallenges(): Promise<Challenge[]> {
  const reviews = await loadReviews();
  return CHALLENGES.filter((c) => !reviews.get(c.slug)?.hidden).map((c) => withReview(c, reviews.get(c.slug)));
}

/** Who approved a card, for the footer of its page. */
export async function reviewerFor(slug: string): Promise<string | null> {
  const r = (await loadReviews()).get(slug);
  return r && r.status === "approved" ? r.reviewer : null;
}
