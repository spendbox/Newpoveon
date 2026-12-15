"use client";
import type { ReactNode } from "react";
import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "framer-motion";

/**
 * Little animated scenes with faceted, low-poly characters, drawn as SVG.
 * Each scene loops quietly. With "reduce motion" switched on they stand still.
 */

interface Look { skin: string; dark: string; hair: string; top: string; topDark: string; doctor?: boolean; cap?: boolean }
const DR: Look = { skin: "#7A4A30", dark: "#5C3420", hair: "#1B1B1F", top: "#FFFFFF", topDark: "#D5DAE2", doctor: true };
const PA1: Look = { skin: "#A56A47", dark: "#85502F", hair: "#2A1A12", top: "#E8523A", topDark: "#B93C26" };
const PA2: Look = { skin: "#8D5A3B", dark: "#6E4128", hair: "#3A3A44", top: "#3A6EA5", topDark: "#27507F", cap: true };

/** A faceted person, about 100 wide and 150 tall, standing with feet off the bottom edge. */
function Person({ look, x = 0, y = 0, scale = 1, flip = false, children }: { look: Look; x?: number; y?: number; scale?: number; flip?: boolean; children?: ReactNode }) {
  const l = look;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) ${flip ? "translate(-100 0)" : ""}`}>
      {/* body */}
      <polygon points="14,84 86,84 98,150 2,150" fill={l.top} />
      <polygon points="14,84 50,84 50,150 2,150" fill={l.topDark} opacity=".55" />
      <polygon points="50,84 86,84 98,150 74,150" fill="#fff" opacity=".12" />
      {l.doctor && <>
        <polygon points="38,84 62,84 50,118" fill="#2FA88A" />
        <polygon points="38,84 50,118 30,150 14,150" fill={l.topDark} opacity=".5" />
        <path d="M38 86c-3 16 4 26 12 26s15-10 12-26" fill="none" stroke="#2F5C73" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="116" r="4.5" fill="#9AA6B2" stroke="#2F5C73" strokeWidth="2" />
      </>}
      {/* neck and head */}
      <polygon points="43,70 57,70 58,86 42,86" fill={l.dark} />
      <polygon points="28,38 50,24 72,38 76,58 64,78 36,78 24,58" fill={l.skin} />
      <polygon points="28,38 50,24 50,78 36,78 24,58" fill={l.dark} opacity=".42" />
      <polygon points="50,50 56,62 48,64" fill={l.dark} opacity=".5" />
      {/* hair or cap */}
      {l.cap ? <>
        <polygon points="26,40 32,22 50,14 68,22 74,40 50,32" fill="#1D2A4D" />
        <polygon points="26,40 32,22 50,14 50,32" fill="#000" opacity=".25" />
        <polygon points="50,32 74,40 90,40 76,32" fill="#1D2A4D" />
      </> : <>
        <polygon points="25,44 30,24 50,14 70,24 75,44 66,32 50,28 34,32" fill={l.hair} />
        <polygon points="25,44 30,24 50,14 50,28 34,32" fill="#fff" opacity=".1" />
      </>}
      {/* face */}
      <circle cx="40" cy="52" r="3" fill="#161B22" />
      <circle cx="60" cy="52" r="3" fill="#161B22" />
      <path d="M42 66c5 5 11 5 16 0" fill="none" stroke="#161B22" strokeWidth="2.4" strokeLinecap="round" />
      {children}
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
        <circle cx="160" cy="44" r="15" fill="#FFC23D" />
        <path d="M160 52.5c-8-5-10-9-10-12a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3-2 7-10 12z" fill="#E8523A" />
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
        <path d="M126 96c-8-5-10-9-10-12a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3-2 7-10 12z" fill="#E8523A" />
        <rect x="110" y="99" width="32" height="3" rx="1.5" fill="#C9D0DA" />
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
      <Person look={PA2} x={110} y={44} scale={0.95} />
      <motion.g style={FB} {...loop({ scale: [1, 1.1, 1] }, { duration: 2.2 })}>
        <path d="M160 6l34 12v26c0 20-14 34-34 42-20-8-34-22-34-42V18z" fill="#E6F4EE" stroke="#136f58" strokeWidth="3" />
        <path d="M144 42l12 12 22-24" fill="none" stroke="#136f58" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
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
