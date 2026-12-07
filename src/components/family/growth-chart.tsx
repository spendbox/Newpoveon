import { chartLines, MAX_MONTHS, type Measure } from "@/lib/family/growth";
import type { Sex } from "@/lib/family/members";

const UNIT: Record<Measure, string> = { weight: "kg", height: "cm", bmi: "BMI" };
const LINE_LABEL = ["3rd", "15th", "50th", "85th", "97th"];

/**
 * A child's measurements on the WHO percentile lines (3rd, 15th, 50th, 85th, 97th).
 * The 50th line is the middle: half of healthy children are above it, half below.
 */
export function GrowthChart({ measure, sex, points, nowMonths }: { measure: Measure; sex: Sex; points: { months: number; value: number; date: string }[]; nowMonths: number }) {
  const ages = [...points.map((p) => p.months), nowMonths];
  const span = Math.max(6, Math.max(...ages) - Math.min(...ages));
  const from = Math.max(0, Math.floor(Math.min(...ages) - span * 0.25));
  const to = Math.min(MAX_MONTHS[measure], Math.ceil(Math.max(...ages) + Math.max(3, span * 0.15)));
  const lines = chartLines(measure, sex, from, to);
  if (lines.length < 2) return null;
  const vals = [...lines.flatMap((l) => l.values), ...points.map((p) => p.value)];
  const lo = Math.floor(Math.min(...vals) * 0.95), hi = Math.ceil(Math.max(...vals) * 1.03);
  const W = 420, H = 320, L = 34, R = 40, T = 22, B = 30;
  const x = (m: number) => L + ((m - from) / (to - from)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const path = (i: number) => lines.map((l, k) => `${k ? "L" : "M"}${x(l.months).toFixed(1)},${y(l.values[i]).toFixed(1)}`).join("");
  const yStep = niceStep((hi - lo) / 5);
  const yTicks: number[] = [];
  for (let v = Math.ceil(lo / yStep) * yStep; v <= hi; v += yStep) yTicks.push(Math.round(v * 10) / 10);
  const years = to - from > 30;
  const xStep = years ? (to - from > 120 ? 24 : 12) : to - from > 12 ? 3 : 1;
  const xTicks: number[] = [];
  for (let m = Math.ceil(from / xStep) * xStep; m <= to; m += xStep) xTicks.push(m);
  const pts = [...points].sort((a, b) => a.months - b.months);
  const last = lines[lines.length - 1];

  return (
    <figure className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${measure} chart with WHO percentile lines`}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth="1" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-[var(--color-subtle)] text-[12px] tabular">{v}</text>
          </g>
        ))}
        {xTicks.map((m) => (
          <text key={m} x={x(m)} y={H - 8} textAnchor="middle" className="fill-[var(--color-subtle)] text-[12px] tabular">{years ? `${m / 12}y` : `${m}m`}</text>
        ))}
        {[0, 4, 1, 3].map((i) => (
          <path key={i} d={path(i)} fill="none" stroke="var(--color-primary)" strokeOpacity={i === 0 || i === 4 ? 0.35 : 0.55} strokeWidth="1.5" strokeDasharray={i === 0 || i === 4 ? "4 4" : undefined} />
        ))}
        <path d={path(2)} fill="none" stroke="var(--color-primary)" strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <text key={i} x={W - R + 6} y={y(last.values[i]) + 4} className="fill-[var(--color-muted)] text-[11px]">{LINE_LABEL[i]}</text>
        ))}
        {pts.length > 1 && <path d={pts.map((p, k) => `${k ? "L" : "M"}${x(p.months).toFixed(1)},${y(p.value).toFixed(1)}`).join("")} fill="none" stroke="var(--color-ink)" strokeWidth="2" />}
        {pts.map((p) => (
          <circle key={p.date + p.months} cx={x(p.months)} cy={y(p.value)} r="4.5" fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth="2">
            <title>{`${p.date}: ${p.value} ${UNIT[measure]}`}</title>
          </circle>
        ))}
        <text x={4} y={12} className="fill-[var(--color-subtle)] text-[12px]">{UNIT[measure]}</text>
      </svg>
      <figcaption className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full bg-ink" /> Your child</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-primary" /> Middle (50th)</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 border-t border-dashed border-primary" /> Usual range edges (3rd and 97th)</span>
      </figcaption>
    </figure>
  );
}

function niceStep(raw: number) {
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p;
}
