import { kidneyForResult, type Values } from "../bioage/phenoage";
import type { LabInput } from "./summary";

/** The latest blood test, for the summary video, if it's from the last 12 months. `today` is YYYY-MM-DD. */
export function labForSummary(
  row: { sample_date: string; pheno_age: number; age_years: number; markers: Values; entered: { sex?: "female" | "male" } | null } | undefined,
  today: string,
): LabInput | null {
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  if (!row || row.sample_date < yearAgo) return null;
  const k = kidneyForResult(row);
  return { phenoAge: row.pheno_age, realAge: row.age_years, kidney: k ? { status: k.status } : null };
}
