/**
 * Haemoglobin genotype odds for each pregnancy (Mendelian inheritance: each parent passes one of
 * their two genes, each with a 50% chance). SS and SC are sickle cell disease.
 */
export const GENOTYPES = ["AA", "AS", "AC", "SS", "SC", "CC"] as const;
export type Genotype = (typeof GENOTYPES)[number];

const ORDER = "ASC";
const norm = (a: string, b: string) => [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join("") as Genotype;

/** The four equally likely children, and the chance of each genotype (out of 4). */
export function children(mum: Genotype, dad: Genotype) {
  const grid = [...mum].flatMap((m) => [...dad].map((d) => norm(m, d)));
  const odds = new Map<Genotype, number>();
  for (const g of grid) odds.set(g, (odds.get(g) ?? 0) + 1);
  return { grid, odds: [...odds.entries()].map(([g, n]) => ({ g, n })).sort((a, b) => ORDER.indexOf(a.g[0]) - ORDER.indexOf(b.g[0]) || ORDER.indexOf(a.g[1]) - ORDER.indexOf(b.g[1])) };
}

export const disease = (g: Genotype) => g === "SS" || g === "SC";

/** CC is not sickle cell disease, but it is a blood condition that needs follow-up, unlike AA or a carrier. */
export const needsCare = (g: Genotype) => g === "CC";

export const MEANING: Record<Genotype, string> = {
  AA: "Normal. No sickle cell disease, not a carrier.",
  AS: "Carrier (trait). Healthy, but can pass the S gene on.",
  AC: "Carrier of the C gene. Healthy, but can pass the C gene on.",
  SS: "Sickle cell disease (sickle cell anaemia).",
  SC: "Sickle cell disease (HbSC), usually milder than SS.",
  CC: "Haemoglobin C disease. Not sickle cell, and usually mild, but not as healthy as AA: it can cause anaemia, tiredness, a large spleen and gallstones. Needs regular check-ups.",
};
