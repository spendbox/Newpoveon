import { ResultCard, StatusLabel } from "@/components/ui";
import { centileText, type GrowthResult } from "@/lib/family/growth";
import type { ElderPart } from "@/lib/family/elder";
import type { EntryKind } from "@/lib/family/members";
import type { Results } from "@/lib/scoring/results";

type Status = "good" | "check" | "act";
const MEASURE_LABEL = { weight: "Weight", height: "Height", bmi: "Weight for height (BMI)" } as const;
const UNIT = { weight: "kg", height: "cm", bmi: "" } as const;

function Box({ title, status, value, children }: { title: string; status: Status; value?: string; children: React.ReactNode }) {
  return (
    <article className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-body text-sm font-medium tracking-normal text-muted">{title}</h3>
        <StatusLabel status={status} />
      </div>
      {value && <p className="font-display text-xl leading-6 font-semibold">{value}</p>}
      <div className="text-[15px] leading-6 text-ink/90">{children}</div>
    </article>
  );
}

const List = ({ items }: { items: string[] }) => (
  <ul className="mt-1 list-disc space-y-1 pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul>
);

/** Results for one saved entry, in the same calm style as the main results. */
export function EntryResult({ kind, result }: { kind: EntryKind; result: Record<string, unknown> | null }) {
  if (!result) return null;
  switch (kind) {
    case "adult": {
      const r = result as unknown as Results;
      return <div className="grid gap-3 md:grid-cols-2">{r.cards.map((c) => <ResultCard key={c.id} card={c} />)}</div>;
    }
    case "elder": {
      const parts = (result.parts ?? []) as ElderPart[];
      return <div className="grid gap-3 md:grid-cols-2">{parts.map((p) => <Box key={p.id} title={p.title} status={p.status} value={p.value}><p>{p.summary}</p></Box>)}</div>;
    }
    case "growth": {
      const r = result as unknown as GrowthResult;
      return (
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 md:grid-cols-3">
            {r.readings.map((g) => (
              <Box key={g.measure} title={MEASURE_LABEL[g.measure]} status={g.status} value={`${g.value}${UNIT[g.measure] ? ` ${UNIT[g.measure]}` : ""} · ${g.label}`}>
                <p className="text-sm text-muted">{g.measure === "bmi" ? "Weight compared with height" : MEASURE_LABEL[g.measure]}: {centileText(g.centile)}.</p>
              </Box>
            ))}
          </div>
          <p className="text-[15px] text-muted">{r.summary}</p>
        </div>
      );
    }
    case "vaccines":
      return <Box title="Vaccines" status={result.status as Status}><p>{String(result.text)}</p></Box>;
    case "milestones": {
      const notYet = (result.notYet ?? []) as string[];
      const unsure = (result.unsure ?? []) as string[];
      return (
        <Box title={`Milestones at ${String(result.label)}`} status={result.status as Status}>
          <p>{String(result.summary)}</p>
          {notYet.length > 0 && <><p className="mt-3 text-sm font-semibold">Not yet</p><List items={notYet} /></>}
          {unsure.length > 0 && <><p className="mt-3 text-sm font-semibold">Not sure</p><List items={unsure} /></>}
        </Box>
      );
    }
    case "psc": {
      const s = result.scores as Record<string, number>;
      return (
        <Box title="Feelings and behaviour (PSC-17)" status={result.status as Status} value={`Total ${s.total} out of 34`}>
          <p>{String(result.summary)}</p>
          <p className="mt-2 text-sm text-muted tabular">Attention {s.attention}/10 · Feelings {s.internalising}/10 · Behaviour {s.externalising}/14</p>
        </Box>
      );
    }
    case "habits": {
      const tips = (result.tips ?? []) as string[];
      return (
        <Box title="Healthy habits" status={result.status as Status} value={String(result.summary)}>
          {tips.length ? <><p className="text-sm font-semibold">Small changes that help</p><List items={tips} /></> : <p>Lovely. Keep it up.</p>}
        </Box>
      );
    }
  }
}

/** One line for the member's page: "Looking good", "Worth checking"... */
export function entryStatus(kind: EntryKind, result: Record<string, unknown> | null): Status | null {
  if (!result) return null;
  if (kind === "adult") {
    const cards = ((result as unknown as Results).cards ?? []);
    return cards.some((c) => c.status === "act") ? "act" : cards.some((c) => c.status === "check") ? "check" : "good";
  }
  if (kind === "elder") {
    const parts = (result.parts ?? []) as ElderPart[];
    return parts.some((p) => p.status === "act") ? "act" : parts.some((p) => p.status === "check") ? "check" : "good";
  }
  return (result.status as Status) ?? null;
}
