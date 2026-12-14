/**
 * Which Poveon tools and health-challenge plans help with each result, so the help sits right beside
 * the result and its "how to improve it" page. Keyed by the result id (the same ids as the learn pages).
 */
import { challengeBySlug } from "@/lib/challenges";
import type { IconName } from "@/components/icons";
import { toolBySlug } from "./registry";
import { RESULT_HELP as MAP } from "./result-map";


export interface Helper { kind: "tool" | "plan"; href: string; name: string; note: string; icon: IconName; tint: string; ink: string }

export function helpersFor(resultId: string): Helper[] {
  const m = MAP[resultId];
  if (!m) return [];
  const out: Helper[] = [];
  for (const s of m.tools) {
    const t = toolBySlug(s);
    if (t && !t.comingSoon) out.push({ kind: "tool", href: `/tools/${t.slug}`, name: t.name, note: t.tagline, icon: t.icon, tint: t.tint, ink: t.ink });
  }
  for (const s of m.plans) {
    const c = challengeBySlug(s);
    if (c) out.push({ kind: "plan", href: `/tools/challenges/${c.slug}`, name: c.title, note: "A plain-language plan: what to do first, when to get help, how to spend less.", icon: "clipboard", tint: "#E3F2EC", ink: "#136F58" });
  }
  return out;
}

export const RESULT_IDS_WITH_HELP = Object.keys(MAP);
export const MAPPED_SLUGS = Object.values(MAP).flatMap((m) => [...m.tools.map((s) => ["tool", s] as const), ...m.plans.map((s) => ["plan", s] as const)]);
