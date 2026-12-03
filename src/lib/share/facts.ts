/**
 * Fun facts people can share from the check: days alive, heartbeats, years asleep, breaths.
 * These are only playful counts from a date of birth, never a health risk or a score.
 * Each one has a public page (/fact/<kind>/<n>) with a picture, so Facebook and others show a nice preview.
 */

export const FACT_KINDS = ["days", "beats", "sleep", "breaths"] as const;
export type FactKind = (typeof FACT_KINDS)[number];

/** Highest believable value for each fact (sleep is stored in tenths of a year). */
const MAX: Record<FactKind, number> = { days: 45_000, beats: 5_000_000_000, sleep: 450, breaths: 1_500_000_000 };

export const isFactKind = (s: string): s is FactKind => (FACT_KINDS as readonly string[]).includes(s);

/** Read a fact from a link; null if it's not one we make. */
export function parseFact(kind: string, n: string): { kind: FactKind; n: number } | null {
  if (!isFactKind(kind) || !/^\d{1,10}$/.test(n)) return null;
  const v = Number(n);
  if (v < 1 || v > MAX[kind]) return null;
  return { kind, n: v };
}

/** The number in a link: sleep years are kept as tenths (9.5 years → 95). */
export const factN = (kind: FactKind, value: number) => Math.round(kind === "sleep" ? value * 10 : value);

const fmt = (n: number) => n.toLocaleString("en-NG");

/** The words around the number, for the page, the picture and the share message. */
export function factWords(kind: FactKind, n: number): { before: string; big: string; after: string; ask: string } {
  switch (kind) {
    case "days": return { before: "I've been alive for", big: fmt(n), after: "days", ask: "How many days have you lived?" };
    case "beats": return { before: "My heart has beaten about", big: fmt(n), after: "times", ask: "How many times has yours?" };
    case "sleep": return { before: "I've spent about", big: `${(n / 10).toFixed(1)} years`, after: "of my life asleep", ask: "How long have you slept?" };
    case "breaths": return { before: "I've taken about", big: fmt(n), after: "breaths so far", ask: "How many have you taken?" };
  }
}

/** The public link for a fact, with a tag so the admin page can see where visitors came from. */
export function factUrl(siteUrl: string, kind: FactKind, n: number) {
  return `${siteUrl}/fact/${kind}/${n}`;
}

export function factMessage(kind: FactKind, n: number) {
  const w = factWords(kind, n);
  return `${w.before} ${w.big} ${w.after}! ${w.ask} Find out on Poveon:`;
}
