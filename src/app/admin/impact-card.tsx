import { impact, proofStats } from "@/lib/impact";
import { StatTile } from "./ui";

const n = (v: number) => v.toLocaleString("en-NG");

/** What Dr. Pove has done: real counts, all time, last 30 days and last 7 days. */
export async function ImpactTiles() {
  // Server component, rendered per request: reading the clock is fine.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [all, d30, d7] = await Promise.all([
    impact(),
    impact(new Date(now - 30 * 864e5)),
    impact(new Date(now - 7 * 864e5)),
  ]);
  const shown = proofStats(all).map((s) => s.label);
  const onLanding = shown.length ? `On the home page: ${shown.join(", ")}` : "Not on the home page yet: each number shows once it reaches 50";
  const note = (k: keyof typeof all) => `${n(d30[k])} in 30 days · ${n(d7[k])} this week`;
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-sm font-bold text-ink">What Dr. Pove has done</h2>
        <p className="text-xs text-muted">{onLanding}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon="clock" tone="violet" title="Minutes of calls" value={n(all.minutes)} note={note("minutes")} href="/admin/dr-pove" />
        <StatTile icon="clipboard" tone="green" title="Checklists sent" value={n(all.checklists)} note={note("checklists")} href="/admin/dr-pove" />
        <StatTile icon="flask" tone="blue" title="Tests recommended" value={n(all.tests)} note={note("tests")} href="/admin/tests" />
        <StatTile icon="pill" tone="amber" title="Medicine plans sent" value={n(all.medPlans)} note={note("medPlans")} href="/admin/medicines" />
      </div>
    </section>
  );
}
