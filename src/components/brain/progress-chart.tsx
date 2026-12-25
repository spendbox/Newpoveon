/**
 * Scores over time on the 100/15 scale, oldest on the left. A dashed line marks the average (100).
 * Plain SVG, so it stays sharp and needs no chart library.
 */
export function ProgressChart({ points, label = "Your scores" }: { points: { score: number; at: string }[]; label?: string }) {
  const W = 320, H = 150, L = 30, R = 10, T = 12, B = 24;
  const pts = [...points].sort((a, b) => a.at.localeCompare(b.at)).slice(-20);
  const lo = Math.min(70, ...pts.map((p) => p.score - 5)), hi = Math.max(130, ...pts.map((p) => p.score + 5));
  const x = (i: number) => (pts.length <= 1 ? L + (W - L - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (s: number) => T + ((hi - s) * (H - T - B)) / (hi - lo);
  const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.score).toFixed(1)}`).join(" ");
  const best = pts.length ? Math.max(...pts.map((p) => p.score)) : null;
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}: ${pts.map((p) => p.score).join(", ")}`}>
        {[lo + 5, 100, hi - 5].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 100 ? "#9aa8a3" : "#e6ebe9"} strokeDasharray={v === 100 ? "4 4" : undefined} />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize="9.5" fill="#7b8a85">{Math.round(v)}</text>
          </g>
        ))}
        <text x={W - R} y={y(100) - 4} textAnchor="end" fontSize="9" fill="#7b8a85">Average</text>
        {pts.length > 1 && <path d={`${d} L${x(pts.length - 1)} ${H - B} L${x(0)} ${H - B}Z`} fill="var(--ga, #136f58)" opacity="0.08" />}
        {pts.length > 1 && <path d={d} fill="none" stroke="var(--ga, #136f58)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.score)} r={i === pts.length - 1 ? 5 : 3.5} fill={p.score === best ? "var(--ga, #136f58)" : "#fff"} stroke="var(--ga, #136f58)" strokeWidth="2" />
            {(i === 0 || i === pts.length - 1) && <text x={x(i)} y={H - 8} textAnchor={pts.length === 1 ? "middle" : i === 0 ? "start" : "end"} fontSize="9.5" fill="#7b8a85">{fmt.format(new Date(p.at))}</text>}
          </g>
        ))}
      </svg>
      {pts.length === 1 && <figcaption className="mt-1 text-center text-[12.5px] text-muted">Play again to see your progress line.</figcaption>}
    </figure>
  );
}
