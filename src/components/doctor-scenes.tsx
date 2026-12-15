"use client";
import { useId, type ReactNode } from "react";
import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "framer-motion";

/**
 * Little animated scenes with faceted, low-poly characters, drawn as SVG.
 * Each scene loops quietly. With "reduce motion" switched on they stand still.
 */

type HairStyle = "curls" | "braids" | "fade" | "wrap";
interface Look { skin: string; dark: string; hair: string; hairLight: string; top: string; topDark: string; style: HairStyle; doctor?: boolean; glasses?: boolean; beard?: boolean; wrap?: string }
const DR: Look = { skin: "#7A4A30", dark: "#5A3420", hair: "#17171B", hairLight: "#34343C", top: "#FFFFFF", topDark: "#D5DAE2", style: "curls", doctor: true, glasses: true };
const PA1: Look = { skin: "#A56A47", dark: "#82502F", hair: "#1E1410", hairLight: "#3D2A20", top: "#E8523A", topDark: "#B93C26", style: "braids" };
const PA2: Look = { skin: "#8D5A3B", dark: "#6A3F26", hair: "#17171B", hairLight: "#34343C", top: "#3A6EA5", topDark: "#27507F", style: "fade", beard: true };
const PA3: Look = { skin: "#6E4129", dark: "#4F2D1B", hair: "#17171B", hairLight: "#34343C", top: "#2FA88A", topDark: "#1F7C65", style: "wrap", wrap: "#F2A93B" };

const CURL_DOTS: [number, number, number][] = [[28, 38, 8], [31, 28, 9], [39, 21, 9], [50, 18, 9], [61, 21, 9], [69, 28, 9], [72, 38, 8], [44, 25, 7], [56, 25, 7], [36, 31, 6], [64, 31, 6]];

/** Hair that sits behind the head (so the face is drawn over it). */
function HairBack({ l }: { l: Look }) {
  if (l.style === "braids") return (
    <g>
      {[[24, 0], [30, 1], [70, 1], [76, 0]].map(([x, k], i) => (
        <g key={i}>
          <path d={`M${x} 40 C${x - 4 - k} 62 ${x - 3 - k} 84 ${x - 2} 104`} stroke={l.hair} strokeWidth="7" strokeLinecap="round" fill="none" />
          {[52, 64, 76, 88].map((y) => <path key={y} d={`M${x - 4 - (y - 52) / 20} ${y}l7 2`} stroke={l.hairLight} strokeWidth="1.6" strokeLinecap="round" />)}
        </g>
      ))}
    </g>
  );
  if (l.style === "curls") return <g fill={l.hair}>{CURL_DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>;
  return null;
}

/** Hair on top of the head. */
function HairFront({ l }: { l: Look }) {
  switch (l.style) {
    case "curls": return <g fill={l.hairLight} opacity=".55">{[[37, 20, 3.5], [50, 16, 4], [63, 20, 3.5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>;
    case "braids": return (
      <g>
        <path d="M26 46 C24 26 36 17 50 17 C64 17 76 26 74 46 C70 36 62 31 50 31 C38 31 30 36 26 46Z" fill={l.hair} />
        <path d="M50 17 L50 31" stroke={l.hairLight} strokeWidth="2" />
        <path d="M34 22 L38 33 M44 18 L45 31 M58 18 L56 31 M66 22 L62 33" stroke={l.hairLight} strokeWidth="1.4" strokeLinecap="round" opacity=".8" />
      </g>
    );
    case "fade": return (
      <g>
        <path d="M27 46 C25 28 37 18 50 18 C63 18 75 28 73 46 C70 38 64 32 50 32 C36 32 30 38 27 46Z" fill={l.hair} />
        <path d="M27 46 C26 38 29 32 34 28 C33 36 31 41 27 46Z" fill={l.hairLight} opacity=".5" />
        <path d="M38 22 C44 19 56 19 62 22" stroke={l.hairLight} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    );
    case "wrap": return (
      <g>
        <path d="M24 44 C22 22 38 12 54 14 C70 16 78 28 76 44 C70 34 62 30 50 30 C38 30 30 34 24 44Z" fill={l.wrap} />
        <path d="M24 44 C22 28 30 18 42 14 C34 24 32 34 24 44Z" fill="#000" opacity=".14" />
        <path d="M54 14 C70 8 84 14 80 26 C76 20 68 18 60 20Z" fill={l.wrap} />
        <path d="M54 14 C70 8 84 14 80 26 C76 20 68 18 60 20Z" fill="#fff" opacity=".18" />
        <path d="M30 34 C40 26 56 24 70 30" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".5" strokeLinecap="round" />
      </g>
    );
  }
}

/** A person, about 100 wide and 150 tall. Smooth shapes with soft facet shading. */
function Person({ look, x = 0, y = 0, scale = 1, flip = false }: { look: Look; x?: number; y?: number; scale?: number; flip?: boolean }) {
  const l = look;
  const id = useId().replace(/:/g, "");
  const bodyD = "M4 150 C6 110 20 90 42 84 L58 84 C80 90 94 110 96 150Z";
  const headD = "M27 46 C27 28 38 20 50 20 C62 20 73 28 73 46 C73 63 66 77 50 79 C34 77 27 63 27 46Z";
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) ${flip ? "translate(-100 0)" : ""}`}>
      <defs>
        <clipPath id={`b${id}`}><path d={bodyD} /></clipPath>
        <clipPath id={`h${id}`}><path d={headD} /></clipPath>
      </defs>
      <HairBack l={l} />
      {/* body */}
      <path d={bodyD} fill={l.top} />
      <g clipPath={`url(#b${id})`}>
        <polygon points="0,84 46,84 40,150 0,150" fill={l.topDark} opacity=".5" />
        <polygon points="62,84 100,100 100,150 74,150" fill="#fff" opacity=".14" />
        {l.doctor ? <>
          <polygon points="38,84 62,84 50,120" fill="#2FA88A" />
          <polygon points="38,84 50,120 36,150 24,150" fill={l.topDark} opacity=".6" />
          <path d="M36 84 L50 120 L28 150" stroke={l.topDark} strokeWidth="2" fill="none" />
          <path d="M64 84 L50 120 L72 150" stroke={l.topDark} strokeWidth="2" fill="none" />
        </> : <path d="M40 84 C44 94 56 94 60 84" fill={l.topDark} opacity=".6" />}
      </g>
      {l.doctor && <>
        <path d="M36 87c-4 18 4 30 14 30s18-12 14-30" fill="none" stroke="#2F5C73" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="119" r="5" fill="#B6C0CB" stroke="#2F5C73" strokeWidth="2" />
      </>}
      {/* neck */}
      <path d="M42 70 L58 70 L60 88 C54 94 46 94 40 88Z" fill={l.dark} />
      {/* ears and head */}
      <ellipse cx="26.5" cy="52" rx="4" ry="6" fill={l.skin} /><ellipse cx="73.5" cy="52" rx="4" ry="6" fill={l.skin} />
      <ellipse cx="26.5" cy="52" rx="1.8" ry="3.5" fill={l.dark} opacity=".5" /><ellipse cx="73.5" cy="52" rx="1.8" ry="3.5" fill={l.dark} opacity=".5" />
      <path d={headD} fill={l.skin} />
      <g clipPath={`url(#h${id})`}>
        <polygon points="20,20 50,20 46,60 40,82 20,82" fill={l.dark} opacity=".34" />
        <polygon points="50,58 56,68 47,70" fill={l.dark} opacity=".4" />
        <polygon points="30,62 44,70 50,80 30,80" fill={l.dark} opacity=".18" />
        {l.beard && <path d="M27 54 C28 76 38 84 50 84 C62 84 72 76 73 54 C68 66 60 70 50 70 C40 70 32 66 27 54Z" fill={l.hair} opacity=".92" />}
      </g>
      {/* face */}
      <path d="M35 44 Q41 41 46 44 M54 44 Q59 41 65 44" stroke={l.hair} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <ellipse cx="41" cy="51" rx="3.2" ry="3.6" fill="#fff" /><ellipse cx="59" cy="51" rx="3.2" ry="3.6" fill="#fff" />
      <circle cx="41.4" cy="51.4" r="2.2" fill="#161B22" /><circle cx="59.4" cy="51.4" r="2.2" fill="#161B22" />
      <circle cx="42" cy="50.6" r=".8" fill="#fff" /><circle cx="60" cy="50.6" r=".8" fill="#fff" />
      {l.glasses && <g fill="none" stroke="#161B22" strokeWidth="1.8"><circle cx="41" cy="51" r="6.5" /><circle cx="59" cy="51" r="6.5" /><path d="M47.5 50h5" /></g>}
      <path d="M44 66 C48 70 52 70 56 66" fill="none" stroke={l.beard ? "#fff" : "#161B22"} strokeWidth="2.2" strokeLinecap="round" />
      <HairFront l={l} />
    </g>
  );
}

const Wrap = ({ children, label, w = 320, h = 200 }: { children: ReactNode; label: string; w?: number; h?: number }) => (
  <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="h-auto w-full">{children}</svg>
);
const FB = { transformBox: "fill-box" as const, transformOrigin: "center" };

function useLoop() {
  const calm = !!useReducedMotion();
  return (anim: TargetAndTransition, extra: Transition = {}): { animate?: TargetAndTransition; transition?: Transition } => (calm ? {} : { animate: anim, transition: { duration: 3, repeat: Infinity, ease: "easeInOut", ...extra } });
}

/** Two people meet: a doctor and a patient join up. */
export function SceneMeet({ onDark = false }: { onDark?: boolean }) {
  const loop = useLoop();
  return (
    <Wrap label="A doctor and a patient connecting" h={onDark ? 170 : 200}>
      {!onDark && <ellipse cx="160" cy="192" rx="130" ry="8" fill="#161B22" opacity=".08" />}
      <motion.g {...loop({ y: [0, -3, 0] })}><Person look={DR} x={36} y={onDark ? 36 : 40} scale={0.95} /></motion.g>
      <motion.g {...loop({ y: [0, -3, 0] }, { delay: 0.5 })}><Person look={PA1} x={190} y={onDark ? 36 : 40} scale={0.95} flip /></motion.g>
      <motion.path d="M118 70C140 40 180 40 202 70" fill="none" stroke={onDark ? "#fff" : "#136f58"} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" {...loop({ strokeDashoffset: [0, -20] }, { duration: 1.2, ease: "linear" })} />
      <motion.g style={FB} {...loop({ scale: [0.85, 1.15, 0.85] }, { duration: 1.6 })}>
        <rect x="140" y="28" width="40" height="28" rx="14" fill="#fff" />
        <polygon points="150,54 148,64 160,55" fill="#fff" />
        {[150, 160, 170].map((cx) => <circle key={cx} cx={cx} cy="42" r="3" fill="#136f58" />)}
      </motion.g>
    </Wrap>
  );
}

/** The patient decides what to share: a switch goes on and a card flies across to the doctor. */
export function SceneShare() {
  const calm = !!useReducedMotion();
  const t = { duration: 4, repeat: Infinity, ease: "easeInOut" as const, times: [0, 0.25, 0.7, 1] };
  return (
    <Wrap label="A patient switches sharing on and a health card goes to the doctor">
      <ellipse cx="160" cy="192" rx="130" ry="8" fill="#161B22" opacity=".08" />
      <Person look={PA2} x={14} y={46} scale={0.9} />
      <Person look={DR} x={226} y={46} scale={0.9} flip />
      <rect x="112" y="150" width="46" height="24" rx="12" fill="#C9D0DA" />
      {!calm && <motion.rect x="112" y="150" width="46" height="24" rx="12" fill="#136f58" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={t} />}
      <motion.circle cy="162" r="9" fill="#fff" initial={{ cx: 124 }} animate={calm ? { cx: 146 } : { cx: [124, 146, 146, 124] }} transition={t} />
      <motion.g initial={{ x: 0, opacity: 0 }} animate={calm ? { x: 70, opacity: 1 } : { x: [0, 0, 110, 110], opacity: [0, 1, 1, 0] }} transition={{ ...t, times: [0, 0.3, 0.7, 0.85] }}>
        <rect x="100" y="70" width="52" height="38" rx="8" fill="#fff" stroke="#C9D0DA" />
        <path d="M108 86h10l4-10 6 20 5-14 3 4h8" fill="none" stroke="#E8523A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="110" y="100" width="32" height="3" rx="1.5" fill="#C9D0DA" />
      </motion.g>
    </Wrap>
  );
}

/** The doctor writes a note: lines draw themselves on a clipboard. */
export function SceneNote() {
  const loop = useLoop();
  const calm = !!useReducedMotion();
  return (
    <Wrap label="A doctor writing a note for a patient">
      <ellipse cx="160" cy="192" rx="130" ry="8" fill="#161B22" opacity=".08" />
      <Person look={DR} x={30} y={44} scale={0.92} />
      <Person look={PA1} x={206} y={50} scale={0.86} flip />
      <g>
        <rect x="118" y="52" width="84" height="104" rx="10" fill="#fff" stroke="#C9D0DA" strokeWidth="2" />
        <rect x="146" y="46" width="28" height="12" rx="5" fill="#2FA88A" />
        {[76, 94, 112, 130].map((y, i) => (
          <motion.path key={y} d={`M132 ${y}h${i === 3 ? 32 : 56}`} stroke={i === 0 ? "#E8523A" : "#9AA6B2"} strokeWidth="4" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={calm ? { pathLength: 1 } : { pathLength: [0, 1, 1, 0] }} transition={{ duration: 4.5, repeat: Infinity, delay: i * 0.35, times: [0, 0.3, 0.85, 1] }} />
        ))}
      </g>
      <motion.g style={FB} {...loop({ scale: [1, 1.12, 1], rotate: [-6, 6, -6] })}>
        <circle cx="236" cy="40" r="15" fill="#EFEDFE" stroke="#7C6CF0" strokeWidth="2" />
        <path d="M230 37a6 6 0 1 1 8 5.6c-2 1-2 2-2 4" fill="none" stroke="#7C6CF0" strokeWidth="2.6" strokeLinecap="round" /><circle cx="236" cy="51" r="1.8" fill="#7C6CF0" />
      </motion.g>
    </Wrap>
  );
}

/** You are in charge: a shield with a tick over the patient, and the link they can cut at any time. */
export function SceneControl() {
  const loop = useLoop();
  return (
    <Wrap label="A patient in control of what they share">
      <ellipse cx="160" cy="192" rx="130" ry="8" fill="#161B22" opacity=".08" />
      <Person look={PA3} x={110} y={58} scale={0.95} />
      <g transform="translate(160 2) scale(.68) translate(-160 0)"><motion.g style={FB} {...loop({ scale: [1, 1.1, 1] }, { duration: 2.2 })}>
        <path d="M160 6l34 12v26c0 20-14 34-34 42-20-8-34-22-34-42V18z" fill="#E6F4EE" stroke="#136f58" strokeWidth="3" />
        <path d="M144 42l12 12 22-24" fill="none" stroke="#136f58" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g></g>
      <motion.g {...loop({ x: [-4, 4, -4] }, { duration: 1.6 })}>
        <path d="M30 120h56" stroke="#9AA6B2" strokeWidth="3" strokeDasharray="4 7" strokeLinecap="round" />
        <path d="M234 120h56" stroke="#9AA6B2" strokeWidth="3" strokeDasharray="4 7" strokeLinecap="round" />
      </motion.g>
    </Wrap>
  );
}

/** Emergency: call 112 and go to hospital. */
export function SceneEmergency() {
  const loop = useLoop();
  return (
    <Wrap label="In an emergency, call 112 or go to the nearest hospital">
      <ellipse cx="160" cy="192" rx="130" ry="8" fill="#161B22" opacity=".08" />
      <Person look={PA1} x={30} y={46} scale={0.95} />
      <g>
        <polygon points="208,70 296,70 296,176 208,176" fill="#DDE3EC" />
        <polygon points="208,70 252,70 252,176 208,176" fill="#C0C9D6" opacity=".6" />
        <polygon points="200,70 252,44 304,70" fill="#9AA6B2" />
        <rect x="236" y="104" width="24" height="26" rx="3" fill="#fff" />
        <rect x="246" y="108" width="4" height="18" fill="#E8523A" /><rect x="239" y="115" width="18" height="4" fill="#E8523A" />
        <rect x="236" y="146" width="24" height="30" fill="#8896A8" />
      </g>
      <motion.g style={FB} {...loop({ scale: [1, 1.1, 1] }, { duration: 1.2 })}>
        <rect x="118" y="30" width="78" height="44" rx="22" fill="#E8523A" />
        <polygon points="130,72 124,88 144,74" fill="#E8523A" />
        <text x="157" y="60" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">112</text>
      </motion.g>
      {[0, 1].map((i) => <motion.circle key={i} cx="157" cy="52" r="26" fill="none" stroke="#E8523A" strokeWidth="2" style={FB} {...loop({ scale: [1, 1.9], opacity: [0.6, 0] }, { duration: 1.8, delay: i * 0.9, ease: "easeOut" })} />)}
    </Wrap>
  );
}

export const SCENES = [SceneMeet, SceneShare, SceneNote, SceneControl, SceneEmergency];

/** Dr Pove's face for the call screen: head and shoulders. */
export function DrPoveBust({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-6 6 112 104" role="img" aria-label="Dr Pove" className={className}>
      <Person look={{ ...DR, glasses: false }} />
    </svg>
  );
}
