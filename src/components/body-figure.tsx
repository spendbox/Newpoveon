"use client";
import { useId, type KeyboardEvent, type ReactNode } from "react";
import type { BodyArea } from "@/content/learn";
import type { Status } from "@/lib/scoring/results";
import { BODY_OUTLINE, HEAD } from "./mannequin";

/** Where each organ sits on the body (viewBox 0 0 300 560), its colour, and the bubble it gets beside the body. */
type Organ = { color: string; short: string; x: number; y: number; d?: string; detail?: string; band?: string; side: "L" | "R"; slot: number };

export const ORGANS: Record<BodyArea, Organ> = {
  mind: { color: "#F29BB2", short: "Mind", x: 150, y: 42, side: "L", slot: 0,
    d: "M131 46c-4-12 5-23 13-22 4-6 15-6 19 0 9-1 15 9 11 17 4 7-2 15-10 13-4 5-14 5-18 0-9 2-17-3-15-8z",
    detail: "M150 26v30M137 38q6 4 13 0M150 44q7 4 14 0" },
  sleep: { color: "#5B7FBF", short: "Sleep", x: 150, y: 108, side: "R", slot: 0, d: "M145 92h10v30c0 3-2 5-5 5s-5-2-5-5z" },
  lungs: { color: "#7FA7E0", short: "Lungs", x: 128, y: 170, side: "L", slot: 1,
    d: "M144 138c-12-2-28 10-30 32-2 18 4 30 14 31 10 1 16-7 16-22zM156 138c12-2 28 10 30 32 2 18-4 30-14 31-10 1-16-7-16-22z" },
  heart: { color: "#E2553A", short: "Heart", x: 160, y: 176, side: "R", slot: 1,
    d: "M160 194s-17-9.5-17-21.5a8.5 8.5 0 0 1 17-3.4 8.5 8.5 0 0 1 17 3.4c0 12-17 21.5-17 21.5z" },
  bp: { color: "#8B7FD6", short: "Pressure", x: 92, y: 196, side: "L", slot: 2, d: "M80 184c8-2 17-2 25 1l-1 20c-8-2-16-2-24 0z" },
  liver: { color: "#B5654A", short: "Liver", x: 134, y: 220, side: "L", slot: 3, d: "M114 214c9-9 38-11 49-4 1 11-9 21-29 23-13 1-22-9-20-19z" },
  sugar: { color: "#F2A541", short: "Sugar", x: 166, y: 234, side: "R", slot: 2, d: "M150 238c6-6 22-10 32-6 3 2 2 6-2 7-9 2-20 5-27 4-3 0-4-3-3-5z" },
  kidneys: { color: "#9B7BD0", short: "Kidneys", x: 124, y: 250, side: "L", slot: 4,
    d: "M127 238c-8 0-11 8-10 15s5 13 11 12c4-1 4-6 2-9-2-3-1-6 1-9 2-3 0-9-4-9zM173 238c8 0 11 8 10 15s-5 13-11 12c-4-1-4-6-2-9 2-3 1-6-1-9-2-3 0-9 4-9z" },
  waist: { color: "#E0B23A", short: "Waist", x: 150, y: 272, side: "R", slot: 3, band: "M114 270c24 8 48 8 72 0" },
  legs: { color: "#3FB68B", short: "Moving", x: 172, y: 400, side: "R", slot: 4,
    d: "M120 330c6 30 8 70 12 100 2 8 12 8 14 0 2-30 4-70 4-100zM180 330c-6 30-8 70-12 100-2 8-12 8-14 0-2-30-4-70-4-100z" },
};

/** Little pictures for the bubbles, drawn in a 48 x 48 box. */
const white = { stroke: "#fff", fill: "none", strokeLinecap: "round" as const };
export function OrganIcon({ area }: { area: BodyArea }): ReactNode {
  const c = ORGANS[area].color;
  switch (area) {
    case "mind": return <><path d="M15 28c-3.5-1.5-4-6-1.5-8.5-.5-4.5 3.5-7.5 7-6.5 1.5-3.5 6.5-4 8.5-1.5 3.5-1.5 8 1 7.5 5 3 1.5 4 5.5 1.5 8.5 1.5 3.5-1 7-5 6.5-1.5 3-6.5 3.5-8.5 1-3.5 1.5-8-.5-8-4-1.5-.5-2-1-2-1.5z" fill={c} /><path d="M24.5 13v22M17.5 21.5q3.5 2.5 7 0M24.5 27.5q4 2.5 8 0M18 29q2.5 1.5 5 0" strokeWidth="1.6" {...white} /></>;
    case "sleep": return <><path d="M26 11.5a12.5 12.5 0 1 0 11 18.5 10 10 0 0 1-11-18.5z" fill={c} /><path d="M31 13h5l-5 5h5" stroke={c} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>;
    case "lungs": return <><path d="M21.5 18.5c-6-1.5-11 5.5-11.5 13-.3 5 1.8 7.5 5.5 7.5 3.8 0 6-2.5 6-7z" fill={c} /><path d="M26.5 18.5c6-1.5 11 5.5 11.5 13 .3 5-1.8 7.5-5.5 7.5-3.8 0-6-2.5-6-7z" fill={c} /><path d="M24 10v12.5M24 22.5l-3.5 3.5M24 22.5l3.5 3.5" stroke="#4F7DC4" strokeWidth="2.2" fill="none" strokeLinecap="round" /></>;
    case "heart": return <><path d="M24 37s-13-7.5-13-16a6.5 6.5 0 0 1 13-2.5 6.5 6.5 0 0 1 13 2.5c0 8.5-13 16-13 16z" fill={c} /><path d="M16.5 20.5a3 3 0 0 1 3-3" strokeWidth="1.6" opacity=".8" {...white} /></>;
    case "bp": return <><path d="M11 31a13 13 0 0 1 26 0" stroke={c} strokeWidth="4.5" fill="none" strokeLinecap="round" /><path d="M24 31l6.5-7.5" stroke="#161B22" strokeWidth="2.2" strokeLinecap="round" /><circle cx="24" cy="31" r="2.8" fill="#161B22" /></>;
    case "liver": return <><path d="M10.5 22.5c4.5-5.5 21-6.5 27-3.5 2.5 1.2 1.5 5.5-1 7.8-5 4.8-12.5 8.8-18.5 8-5.5-.8-9.5-8.3-7.5-12.3z" fill={c} /><path d="M27 19.5c-1 4-3 7.5-6 10" strokeWidth="1.5" opacity=".6" {...white} /></>;
    case "sugar": return <><path d="M24 10.5c5.5 7.5 9.5 12.5 9.5 18a9.5 9.5 0 0 1-19 0c0-5.5 4-10.5 9.5-18z" fill={c} /><path d="M19.5 28.5a4.5 4.5 0 0 0 3.5 4.5" strokeWidth="1.8" opacity=".85" {...white} /></>;
    case "kidneys": return <><path d="M18.5 13.5c-5 0-8.5 5-8.5 10.5s3.5 10.5 8.5 10.5c3 0 4.2-3 2.3-5.2-2.3-2.8-2.3-7.8 0-10.6 1.9-2.2.7-5.2-2.3-5.2z" fill={c} /><path d="M29.5 13.5c5 0 8.5 5 8.5 10.5s-3.5 10.5-8.5 10.5c-3 0-4.2-3-2.3-5.2 2.3-2.8 2.3-7.8 0-10.6-1.9-2.2-.7-5.2 2.3-5.2z" fill={c} /></>;
    case "waist": return <><rect x="9" y="19" width="30" height="10" rx="3" fill={c} /><path d="M13 19v4M17 19v6M21 19v4M25 19v6M29 19v4M33 19v6" strokeWidth="1.4" {...white} /></>;
    case "legs": return <>
      <ellipse cx="18" cy="29" rx="4.6" ry="7" transform="rotate(-8 18 29)" fill={c} /><circle cx="15.5" cy="19.5" r="1.6" fill={c} /><circle cx="19" cy="18.8" r="1.6" fill={c} /><circle cx="22" cy="20" r="1.4" fill={c} />
      <ellipse cx="30" cy="22" rx="4.6" ry="7" transform="rotate(8 30 22)" fill={c} /><circle cx="26" cy="13" r="1.4" fill={c} /><circle cx="29" cy="11.8" r="1.6" fill={c} /><circle cx="32.5" cy="12.5" r="1.6" fill={c} />
    </>;
  }
}

const STATUS_FILL: Record<Status, string> = { good: "var(--color-primary)", check: "var(--color-sun)", act: "var(--color-coral)" };
const AREAS = Object.keys(ORGANS) as BodyArea[];
const bubbleAt = (a: BodyArea): [number, number] => [ORGANS[a].side === "L" ? -8 : 308, 52 + ORGANS[a].slot * 104];

/**
 * A body with coloured organs and a bubble for each one around it. The picked organ glows and its bubble
 * grows into a round close-up. `enabled` lists the areas people can pick; `status` adds a coloured dot.
 */
export function BodyFigure({ selected, onPick, enabled = AREAS, status, labels }: {
  selected: BodyArea; onPick: (a: BodyArea) => void; enabled?: BodyArea[]; status?: Partial<Record<BodyArea, Status | null>>; labels: Record<BodyArea, string>;
}) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `${n}-${u}`;
  const can = (a: BodyArea) => enabled.includes(a);
  const key = (a: BodyArea) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(a); } };
  const sel = ORGANS[selected];
  const [bx, by] = bubbleAt(selected);
  const lx = sel.side === "L" ? bx + 14 : bx - 14;

  return (
    <svg viewBox="-50 0 400 560" className="h-auto w-full overflow-visible" role="group" aria-label="Body areas: pick one to see what we check">
      <defs>
        <linearGradient id={id("skin")} gradientUnits="userSpaceOnUse" x1="0" x2="300" y1="0" y2="0">
          <stop offset="0" stopColor="#DCE5F1" /><stop offset=".5" stopColor="#F8FAFD" /><stop offset="1" stopColor="#DCE5F1" />
        </linearGradient>
        <filter id={id("glow")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id={id("body")}><path d={BODY_OUTLINE} /></clipPath>
        <clipPath id={id("head")}><path d={HEAD} /></clipPath>
        <clipPath id={id("lens")}><circle cx={lx} cy={by} r="50" /></clipPath>
      </defs>

      <ellipse cx="150" cy="556" rx="62" ry="6" fill="#161b22" opacity=".07" />
      <path d={BODY_OUTLINE} fill={`url(#${id("skin")})`} stroke="#c9d3e2" strokeWidth="1.4" />
      <path d={HEAD} fill={`url(#${id("skin")})`} stroke="#c9d3e2" strokeWidth="1.4" />

      {/* Organs on the body: tap them too */}
      {AREAS.map((a) => {
        const o = ORGANS[a];
        const op = a === selected ? 1 : can(a) ? 0.5 : 0.25;
        const clip = `url(#${id(a === "mind" ? "head" : "body")})`;
        return (
          <g key={a} aria-hidden="true" onClick={can(a) ? () => onPick(a) : undefined} className={can(a) ? "cursor-pointer" : undefined}>
            {o.band
              ? <path d={o.band} fill="none" stroke={o.color} strokeWidth="5" strokeDasharray="2 6" strokeLinecap="round" opacity={op} clipPath={clip} />
              : <g clipPath={clip}><path d={o.d} fill={o.color} opacity={a === "legs" ? op * 0.55 : op} filter={a === selected ? `url(#${id("glow")})` : undefined} /></g>}
            {o.detail && <path d={o.detail} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity={op * 0.8} />}
          </g>
        );
      })}

      {/* Lines from each organ to its bubble */}
      {AREAS.map((a) => {
        const o = ORGANS[a], [x, y] = bubbleAt(a), on = a === selected;
        return (
          <g key={a} aria-hidden="true" opacity={can(a) ? 1 : 0.35}>
            <path d={`M${o.x} ${o.y}L${x} ${y}`} stroke={on ? o.color : "#c9d3e2"} strokeWidth={on ? 1.8 : 1} strokeDasharray={on ? undefined : "3 4"} />
            <circle cx={o.x} cy={o.y} r={on ? 4 : 2.5} fill={on ? o.color : "#b9c2cf"} />
          </g>
        );
      })}

      {/* Bubbles */}
      {AREAS.filter((a) => a !== selected).map((a) => {
        const [x, y] = bubbleAt(a), st = status?.[a];
        const active = can(a);
        return (
          <g key={a} transform={`translate(${x} ${y})`} opacity={active ? 1 : 0.35}
            {...(active ? { role: "button", tabIndex: 0, "aria-label": labels[a], "aria-pressed": false, onClick: () => onPick(a), onKeyDown: key(a), className: "bm-bubble cursor-pointer outline-none" } : { "aria-hidden": true })}>
            <circle r="30" fill="transparent" />
            <circle className="bm-ring" r="24" fill="#fff" stroke="#e2e6ec" strokeWidth="2" />
            <g transform="translate(-20.4 -20.4) scale(.85)"><OrganIcon area={a} /></g>
            {st && <circle cx="18" cy="-18" r="6.5" fill={STATUS_FILL[st]} stroke="#fff" strokeWidth="2.5" />}
            <text y="41" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="#59616d">{ORGANS[a].short}</text>
          </g>
        );
      })}

      {/* The picked bubble grows into a close-up */}
      <g key={selected} className="bm-pop" role="button" tabIndex={0} aria-label={labels[selected]} aria-pressed="true" onKeyDown={key(selected)}>
        <circle className="bm-halo" cx={lx} cy={by} r="62" fill={sel.color} opacity=".14" />
        <circle cx={lx} cy={by} r="54" fill="#fff" stroke={sel.color} strokeOpacity=".35" strokeWidth="3" />
        <g clipPath={`url(#${id("lens")})`}><g transform={`translate(${lx - 45} ${by - 45}) scale(1.875)`}><OrganIcon area={selected} /></g></g>
        {status?.[selected] && <circle cx={lx + 38} cy={by - 38} r="8" fill={STATUS_FILL[status[selected]!]} stroke="#fff" strokeWidth="3" />}
        <rect x={lx - 42} y={by + 44} width="84" height="26" rx="13" fill="#161b22" />
        <text x={lx} y={by + 61.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{sel.short}</text>
      </g>
    </svg>
  );
}
