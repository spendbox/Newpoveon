import { dataA } from "./data-a";
import { dataB } from "./data-b";
import { dataC } from "./data-c";
import { dataD } from "./data-d";
import { dataE } from "./data-e";
import { dataF } from "./data-f";
import type { Challenge } from "./types";

export * from "./types";

/** The cards, in the order shown to people. ADD NEW ONES AT THE END of each file. */
export const CHALLENGES: Challenge[] = [...dataA, ...dataB, ...dataC, ...dataD, ...dataE, ...dataF];

export const challengeBySlug = (slug: string) => CHALLENGES.find((c) => c.slug === slug) ?? null;

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

/** Words that don't help find anything. */
const STOP = new Set(["the", "a", "an", "my", "i", "me", "is", "am", "of", "and", "to", "for", "with", "in", "on", "it", "have", "has", "how", "do", "can", "cant", "wont", "not"]);

/**
 * Challenges that match what someone typed, best first. Plain word matching on the title and the
 * everyday words list; a typed word matches the start of any word, so "diab" finds diabetes.
 */
export function searchChallenges(text: string, list: Challenge[] = CHALLENGES): Challenge[] {
  const words = norm(text).split(" ").filter((w) => w.length >= 2 && !STOP.has(w));
  if (!words.length) return [];
  return list
    .map((c) => {
      const title = norm(c.title).split(" ");
      const syn = c.words.flatMap((w) => norm(w).split(" "));
      let score = 0;
      for (const w of words) {
        if (title.some((t) => t.startsWith(w))) score += 3;
        else if (syn.some((t) => t.startsWith(w))) score += 2;
        else return { c, score: 0 }; // every typed word must match something
      }
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || CHALLENGES.indexOf(a.c) - CHALLENGES.indexOf(b.c))
    .map((x) => x.c);
}
