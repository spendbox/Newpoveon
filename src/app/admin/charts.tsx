"use client";
import { useEffect, useRef, useState } from "react";

export type Point = { label: string; long: string; value: number };
type Unit = "money" | "count" | "minutes";

const fmt = (n: number, u: Unit) =>
  u === "money" ? `₦${Math.round(n).toLocaleString("en-NG")}` : u === "minutes" ? `${(Math.round(n * 10) / 10).toLocaleString("en-NG")} min` : Math.round(n).toLocaleString("en-NG");
const short = (n: number, u: Unit) => {
  const p = u === "money" ? "₦" : "";
  const v = n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}m` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n >= 1e3 ? `${Math.round(n / 100) / 10}k` : `${Math.round(n)}`;
  return p + v;
};
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= v) ?? 10) * p;
}

/**
 * A line with a soft fill under it, for one number over time (money, people, minutes).
 * Hover or tap anywhere on the chart to read the exact value for that day.
 */
export function TrendChart({ points, unit = "count", color = "#16705C", height = 200, name }: { points: Point[]; unit?: Unit; color?: string; height?: number; name: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = height, top = 14, bottom = 24, left = 44, right = 10;
  const plotW = width - left - right, plotH = H - top - bottom;
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const x = (i: number) => left + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = points.length ? `${line} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";
  const every = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(plotW / 64))));
  const total = points.reduce((n, p) => n + p.value, 0);
  const gid = `g-${name.replace(/\W/g, "")}`;

  const pick = (clientX: number) => {
    const r = wrap.current?.getBoundingClientRect();
    if (!r || !points.length) return;
    const i = Math.round(((clientX - r.left - left) / plotW) * (points.length - 1));
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  };

  return (
    <div ref={wrap} className="relative select-none" onMouseLeave={() => setHover(null)}
      onMouseMove={(e) => pick(e.clientX)} onTouchStart={(e) => pick(e.touches[0].clientX)} onTouchMove={(e) => pick(e.touches[0].clientX)}>
      <svg width={width} height={H} role="img" aria-label={`${name}: ${fmt(total, unit)} in total over ${points.length} points.`} className="block">
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={left} x2={width - right} y1={y(t * max)} y2={y(t * max)} stroke={t === 0 ? "var(--chart-base)" : "var(--chart-grid)"} />
            <text x={left - 8} y={y(t * max) + 4} textAnchor="end" fontSize="11" fill="var(--chart-text)">{short(t * max, unit)}</text>
          </g>
        ))}
        {area && <path d={area} fill={`url(#${gid})`} />}
        {line && <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {points.map((p, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--chart-text)">{p.label}</text>)}
        {hover !== null && points[hover] && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={top} y2={y(0)} stroke="var(--chart-ink)" strokeOpacity="0.25" />
            <circle cx={x(hover)} cy={y(points[hover].value)} r="5" fill="var(--color-surface)" stroke={color} strokeWidth="2.5" />
          </g>
        )}
      </svg>
      {hover !== null && points[hover] && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] shadow-[var(--shadow-md)]"
          style={{ left: Math.min(Math.max(0, x(hover) - 70), width - 150) }}>
          <p className="text-muted">{points[hover].long}</p>
          <p className="font-display text-base font-semibold tabular">{fmt(points[hover].value, unit)}</p>
        </div>
      )}
    </div>
  );
}
