import { SHAPES, type Cell } from "@/lib/brain/iq";

/** Where 1 to 6 shapes sit in a square. */
const SPOTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 50], [70, 50]],
  3: [[50, 28], [28, 70], [72, 70]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[24, 34], [50, 34], [76, 34], [24, 66], [50, 66], [76, 66]],
};
const RADIUS: Record<number, number> = { 1: 30, 2: 18, 3: 16, 4: 15, 5: 12, 6: 11 };
const SCALE = [0.55, 0.78, 1];
const FILL = ["#ffffff", "#8a9a94", "#0f2b24"];

const poly = (x: number, y: number, r: number, n: number, turn = -90, inner = 0) =>
  Array.from({ length: inner ? n * 2 : n }, (_, i) => {
    const rr = inner && i % 2 ? r * inner : r;
    const a = ((turn + (i * 360) / (inner ? n * 2 : n)) * Math.PI) / 180;
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

function Shape({ shape, x, y, r, fill }: { shape: number; x: number; y: number; r: number; fill: string }) {
  const p = { fill, stroke: "#0f2b24", strokeWidth: 2.2, strokeLinejoin: "round" as const };
  switch (SHAPES[shape]) {
    case "circle": return <circle cx={x} cy={y} r={r * 0.9} {...p} />;
    case "square": return <rect x={x - r * 0.8} y={y - r * 0.8} width={r * 1.6} height={r * 1.6} {...p} />;
    case "triangle": return <polygon points={poly(x, y + r * 0.12, r, 3)} {...p} />;
    case "diamond": return <polygon points={poly(x, y, r, 4)} {...p} />;
    case "hexagon": return <polygon points={poly(x, y, r * 0.95, 6, 0)} {...p} />;
    default: return <polygon points={poly(x, y, r, 5, -90, 0.45)} {...p} />;
  }
}

/** One square of a puzzle, drawn as a picture that scales to any size. */
export function PuzzleCell({ cell, label }: { cell: Cell; label?: string }) {
  const r = RADIUS[cell.count] * SCALE[cell.size];
  return (
    <svg viewBox="0 0 100 100" className="block size-full" role="img" aria-label={label ?? `${cell.count} ${SHAPES[cell.shape]}${cell.count > 1 ? "s" : ""}`}>
      {SPOTS[cell.count].map(([x, y], i) => <Shape key={i} shape={cell.shape} x={x} y={y} r={r} fill={FILL[cell.fill]} />)}
    </svg>
  );
}

/** The 3 × 3 grid with the last square missing (or filled in with the picked choice). */
export function PuzzleGrid({ grid, picked }: { grid: Cell[]; picked?: Cell | null }) {
  return (
    <div className="mx-auto grid w-full max-w-[330px] grid-cols-3 gap-1.5 rounded-[20px] bg-[var(--gs,#dfe7e4)] p-1.5">
      {grid.map((c, i) => <div key={i} className="aspect-square rounded-[10px] bg-white p-1"><PuzzleCell cell={c} /></div>)}
      <div className={`grid aspect-square place-items-center rounded-[10px] p-1 ${picked ? "bg-white ring-[3px] ring-[var(--ga,#136f58)]" : "border-2 border-dashed border-[#8a9a94] bg-white/60"}`}>
        {picked ? <PuzzleCell cell={picked} /> : <span className="text-[32.5px] font-bold text-[#8a9a94]">?</span>}
      </div>
    </div>
  );
}
