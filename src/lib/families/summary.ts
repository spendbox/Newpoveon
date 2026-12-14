/**
 * The basic family summary: pure helpers, no database. Only areas that are safe to share are ever
 * included, and only a status (never a number or an answer). Feelings, worries, alcohol, smoking and
 * kidney results are left out on purpose: the family agreement promises they are never shared.
 */
export type Status = "good" | "check" | "act";

export const SHARED_AREAS = ["heart", "bp", "diabetes", "body", "sleep", "activity", "steady"] as const;
export type Area = (typeof SHARED_AREAS)[number];

export const AREA_LABEL: Record<Area, string> = { heart: "Heart", bp: "Blood pressure", diabetes: "Diabetes risk", body: "Weight", sleep: "Sleep", activity: "Moving", steady: "Balance and falls" };
export const STATUS_LABEL: Record<Status, string> = { good: "Looking good", check: "Worth a look", act: "Needs action" };

export interface AreaStatus { area: Area; status: Status }

const rank: Record<Status, number> = { good: 0, check: 1, act: 2 };
const isStatus = (s: unknown): s is Status => s === "good" || s === "check" || s === "act";

/** Pull the shareable areas out of a stored results object. Anything unexpected is ignored. */
export function summaryFromResults(results: unknown): AreaStatus[] {
  const cards = (results as { cards?: unknown } | null)?.cards;
  if (!Array.isArray(cards)) return [];
  const worst = new Map<Area, Status>();
  for (const c of cards as { id?: unknown; status?: unknown }[]) {
    if (!c || !(SHARED_AREAS as readonly unknown[]).includes(c.id) || !isStatus(c.status)) continue;
    const a = c.id as Area;
    const had = worst.get(a);
    if (!had || rank[c.status] > rank[had]) worst.set(a, c.status);
  }
  return SHARED_AREAS.filter((a) => worst.has(a)).map((a) => ({ area: a, status: worst.get(a)! }));
}

/** The falls part of an older person's strength and steadiness check, as one shareable area. */
export function summaryFromElder(result: unknown): AreaStatus[] {
  const parts = (result as { parts?: unknown } | null)?.parts;
  if (!Array.isArray(parts)) return [];
  const f = (parts as { id?: unknown; status?: unknown }[]).find((p) => p?.id === "falls");
  return f && isStatus(f.status) ? [{ area: "steady", status: f.status }] : [];
}

export interface PersonView {
  key: string;
  name: string;
  /** Who they are to the family, e.g. "Dad", or "Looked after by Ada". */
  note: string | null;
  you: boolean;
  /** They chose to hide their summary: show nothing else. */
  hidden: boolean;
  areas: AreaStatus[];
  checkedAt: string | null;
  /** Where to open this person (only for people you look after yourself). */
  href?: string;
  /** The picture they chose for themselves (people who joined only). */
  avatar?: string | null;
}

export interface Suggestion { id: string; tone: "act" | "check"; title: string; note: string; href: string }

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Gentle next steps from what others have chosen to share. Hidden people give nothing, so hiding a
 * summary hides the suggestions that come from it. You get none about yourself here.
 */
export function familySuggestions(people: PersonView[], familyId: string): Suggestion[] {
  const out: Suggestion[] = [];
  const href = `/account/families/${familyId}`;
  for (const p of people) {
    if (p.you || p.hidden) continue;
    const n = first(p.name);
    if (!p.areas.length) {
      out.push({ id: `${p.key}:start`, tone: "check", title: `Invite ${n} to do a health check`, note: "Nothing to see yet", href });
      continue;
    }
    const st = (a: Area) => p.areas.find((x) => x.area === a)?.status;
    const bp = st("bp"), dia = st("diabetes"), heart = st("heart");
    if (bp === "act" || bp === "check") out.push({ id: `${p.key}:bp`, tone: bp === "act" ? "act" : "check", title: `${n}'s blood pressure is worth a look`, note: "A home reading and a clinic visit can help", href: "/tools/family-watch" });
    if (dia === "act" || dia === "check") out.push({ id: `${p.key}:dia`, tone: dia === "act" ? "act" : "check", title: `${n}: a blood sugar test could help`, note: "A simple test at home or a lab", href: "/home-tests" });
    const steady = st("steady");
    if (steady === "act" || steady === "check") out.push({ id: `${p.key}:steady`, tone: steady === "act" ? "act" : "check", title: `${n} may be at risk of falling`, note: "Clear floors, good lighting, and ask a doctor to check balance and medicines", href });
    if (heart === "act") out.push({ id: `${p.key}:heart`, tone: "act", title: `${n}'s heart area needs attention`, note: "A doctor visit is a good next step", href });
    const soft = (["body", "sleep", "activity", "steady"] as Area[]).filter((a) => st(a) === "act");
    if (soft.length && !out.some((o) => o.id.startsWith(`${p.key}:`))) out.push({ id: `${p.key}:soft`, tone: "check", title: `Encourage ${n} on ${AREA_LABEL[soft[0]].toLowerCase()}`, note: "Small steps together work best", href });
  }
  out.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "act" ? -1 : 1));
  return out.slice(0, 5);
}
