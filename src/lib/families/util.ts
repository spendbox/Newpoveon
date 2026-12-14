/** Small checks for families that need no database (so they can be tested). */
export const emailOk = (e: string) => /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(e) && e.length <= 120;
export const cleanLabel = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 30);
export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40);
export const sameEmail = (a: string | null | undefined, b: string) => !!a && a.trim().toLowerCase() === b.trim().toLowerCase();
export const maskEmail = (e: string) => { const [u, d] = e.split("@"); return `${u.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(6, u.length - 1)))}@${d}`; };

/** The pictures a family can choose from (all exist in the app's icon set). */
export const FAMILY_ICONS = ["family", "home", "heart", "shield", "sun", "leaf", "moon", "trophy", "target", "dna"] as const;
export type FamilyIcon = (typeof FAMILY_ICONS)[number];
export const cleanIcon = (s: unknown): FamilyIcon => ((FAMILY_ICONS as readonly string[]).includes(s as string) ? (s as FamilyIcon) : "family");
