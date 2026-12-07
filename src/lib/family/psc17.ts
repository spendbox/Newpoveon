/**
 * Pediatric Symptom Checklist-17 (PSC-17), for children aged 4 to 16, answered by a parent.
 * Gardner et al. 1999; Jellinek & Murphy. Free to use. Never 0, Sometimes 1, Often 2.
 * Cut-offs: attention 7+, internalising 5+, externalising 7+, total 15+.
 */

export type PscScale = "attention" | "internalising" | "externalising";
export const PSC_ITEMS: { id: string; text: string; scale: PscScale }[] = [
  { id: "psc1", text: "Fidgety, unable to sit still", scale: "attention" },
  { id: "psc2", text: "Feels sad, unhappy", scale: "internalising" },
  { id: "psc3", text: "Daydreams too much", scale: "attention" },
  { id: "psc4", text: "Refuses to share", scale: "externalising" },
  { id: "psc5", text: "Does not understand other people's feelings", scale: "externalising" },
  { id: "psc6", text: "Feels hopeless", scale: "internalising" },
  { id: "psc7", text: "Has trouble concentrating", scale: "attention" },
  { id: "psc8", text: "Fights with other children", scale: "externalising" },
  { id: "psc9", text: "Is down on him or herself", scale: "internalising" },
  { id: "psc10", text: "Blames others for his or her troubles", scale: "externalising" },
  { id: "psc11", text: "Seems to be having less fun", scale: "internalising" },
  { id: "psc12", text: "Does not listen to rules", scale: "externalising" },
  { id: "psc13", text: "Acts as if driven by a motor", scale: "attention" },
  { id: "psc14", text: "Teases others", scale: "externalising" },
  { id: "psc15", text: "Worries a lot", scale: "internalising" },
  { id: "psc16", text: "Takes things that do not belong to him or her", scale: "externalising" },
  { id: "psc17", text: "Distracted easily", scale: "attention" },
];
export const PSC_OPTIONS = [{ value: 0, label: "Never" }, { value: 1, label: "Sometimes" }, { value: 2, label: "Often" }] as const;
export const PSC_CUTOFF: Record<PscScale | "total", number> = { attention: 7, internalising: 5, externalising: 7, total: 15 };
const SCALE_TEXT: Record<PscScale, string> = {
  attention: "attention and concentration", internalising: "feelings like sadness and worry", externalising: "behaviour, like rules and getting on with others",
};

export function cleanPsc(input: unknown): Record<string, number> | null {
  if (!input || typeof input !== "object") return null;
  const a = (input as Record<string, unknown>).answers as Record<string, unknown> | undefined;
  if (!a || typeof a !== "object") return null;
  const out: Record<string, number> = {};
  for (const i of PSC_ITEMS) {
    const v = Number(a[i.id]);
    if (v !== 0 && v !== 1 && v !== 2) return null;
    out[i.id] = v;
  }
  return out;
}

export function scorePsc(answers: Record<string, number>) {
  const scores = { attention: 0, internalising: 0, externalising: 0, total: 0 };
  for (const i of PSC_ITEMS) {
    const v = answers[i.id] ?? 0;
    scores[i.scale] += v;
    scores.total += v;
  }
  const flagged = (["attention", "internalising", "externalising"] as PscScale[]).filter((s) => scores[s] >= PSC_CUTOFF[s]);
  const high = flagged.length > 0 || scores.total >= PSC_CUTOFF.total;
  const summary = high
    ? `The answers point to some difficulty with ${flagged.length ? flagged.map((s) => SCALE_TEXT[s]).join(" and ") : "how they're coping overall"}. This is common and help works well. Talk to their doctor, and their teacher may have useful insight too.`
    : "No areas above the usual range. Keep talking with them about how school and friends are going.";
  return { scores, flagged, status: (high ? "check" : "good") as "good" | "check", summary };
}
