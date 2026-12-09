"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";
import { KIND_LABEL, TOPIC_LABEL, TOPIC_PAYOFF, type Card, type Kind } from "@/lib/cards/types";
import { cardSpeech, fingerprint } from "@/lib/video/lines";
import { back, clip, easeOut, prog, type Timeline } from "@/lib/video/timeline";
import { PlayGlyph, VideoPlayer, primeAudio } from "./player";

type CardLike = Pick<Card, "id" | "kind" | "topic" | "title" | "body" | "why">;

const LOOK: Record<Kind, { bg: string; ink: string; soft: string; accent: string }> = {
  habit: { bg: "#FFD166", ink: "#10221D", soft: "rgba(16,34,29,.08)", accent: "#10221D" },
  swap: { bg: "#8FD3BF", ink: "#10221D", soft: "rgba(16,34,29,.08)", accent: "#10221D" },
  win: { bg: "#D9452B", ink: "#FFFFFF", soft: "rgba(255,255,255,.14)", accent: "#FFD166" },
  fact: { bg: "#1D2A4D", ink: "#FFFFFF", soft: "rgba(255,255,255,.1)", accent: "#FFD166" },
  challenge: { bg: "#0E2A24", ink: "#FFFFFF", soft: "rgba(255,255,255,.1)", accent: "#FFD166" },
  check: { bg: "#F4EFE6", ink: "#10221D", soft: "rgba(16,34,29,.07)", accent: "#136F58" },
};
const KIND_ICON = { habit: "target", swap: "veg", win: "sun", fact: "question", challenge: "trophy", check: "shield" } as const;

/** Splits a card's words into sentences, timed by length across the recording. */
function cardTimeline(c: CardLike) {
  const text = cardSpeech(c);
  const voice = clip("cards", c.id, text, fingerprint(text));
  const start = 0.6;
  const parts: { part: "title" | "body" | "why"; s: string }[] = [
    { part: "title" as const, s: c.title },
    ...c.body.split(/(?<=[.?!])\s+/).map((s) => ({ part: "body" as const, s })),
    ...c.why.split(/(?<=[.?!])\s+/).map((s) => ({ part: "why" as const, s })),
  ].filter((x) => x.s.trim());
  const weight = (s: string) => s.length + 12;
  const total = parts.reduce((n, p) => n + weight(p.s), 0);
  let t = start;
  const lines = parts.map((p) => { const d = (voice.dur * weight(p.s)) / total; const l = { scene: p.part, text: p.s, at: t, end: t + d }; t += d; return l; });
  const first = (k: string) => lines.find((l) => l.scene === k)?.at ?? t;
  const end = start + voice.dur;
  const duration = end + 2.8;
  const tl: Timeline = {
    lines, duration,
    clips: voice.src ? [{ src: voice.src, at: start }] : [],
    scenes: { title: [0, duration], body: [first("body"), duration], why: [first("why"), end], payoff: [end + 0.1, duration] },
  };
  return tl;
}

const rise = (t: number, s: number, d = 0.5): CSSProperties => {
  const k = easeOut(prog(t, s, s + d));
  return { opacity: k, transform: `translateY(${(1 - k) * 2.5}cqh)` };
};

function Draw({ c, tl, t }: { c: CardLike; tl: Timeline; t: number }) {
  const L = LOOK[c.kind];
  const S = tl.scenes;
  const words = c.title.split(" ");
  const tEnd = tl.lines.find((l) => l.scene === "title")?.end ?? 1.5;
  const whyIn = prog(t, S.why[0] - 0.1, S.why[0] + 0.5), payIn = prog(t, S.payoff[0], S.payoff[0] + 0.6);
  return (
    <div className="absolute inset-0 flex flex-col px-[8cqw] pt-[14cqh] text-left" style={{ background: L.bg, color: L.ink }}>
      <div className="absolute top-[4.5cqh] left-[8cqw] flex items-center gap-[2cqw]"><PoveonMark size={20} /><span className="font-display text-[4.2cqw] font-bold">Poveon</span></div>
      {/* big faint icon */}
      <div className="absolute -right-[12cqw] -bottom-[6cqh] opacity-[.08]" style={{ transform: `rotate(${-8 + Math.sin(t / 2) * 3}deg)` }}><Icon name={KIND_ICON[c.kind]} size={300} strokeWidth={2} /></div>

      <div className="flex items-center justify-between gap-[3cqw]" style={rise(t, 0.15)}>
        <span className="inline-flex items-center gap-[1.5cqw] rounded-full px-[3.5cqw] py-[1cqh] text-[3.3cqw] font-bold tracking-[0.06em] whitespace-nowrap uppercase" style={{ background: L.soft }}>
          <Icon name={KIND_ICON[c.kind]} size={14} strokeWidth={2.4} /> {KIND_LABEL[c.kind]}
        </span>
        <span className="truncate text-[3.4cqw] font-semibold opacity-70">{TOPIC_LABEL[c.topic]}</span>
      </div>

      <h2 className="mt-[4cqh] font-display text-[10.5cqw] leading-[1.04] font-bold tracking-[-0.01em]">
        {words.map((w, i) => {
          const s = 0.5 + ((tEnd - 0.6) * i) / Math.max(1, words.length);
          const k = back(prog(t, s, s + 0.45));
          return <span key={i} className="inline-block" style={{ opacity: prog(t, s, s + 0.15), transform: `translateY(${(1 - k) * 2}cqh)`, marginRight: "0.22em" }}>{w}</span>;
        })}
      </h2>

      <p className="mt-[2.5cqh] text-[5cqw] leading-snug font-medium opacity-90" style={rise(t, S.body[0] - 0.1)}>{c.body}</p>

      <div className="mt-[3cqh] rounded-[5cqw] p-[4.5cqw]" style={{ background: L.soft, opacity: whyIn * (1 - payIn * 0.35), transform: `translateY(${(1 - easeOut(whyIn)) * 3}cqh)` }}>
        <p className="text-[3.1cqw] font-bold tracking-[0.1em] uppercase opacity-60">Why it works</p>
        <p className="mt-[0.8cqh] text-[4.3cqw] leading-snug font-medium">{c.why}</p>
      </div>

      <div className="mt-[2cqh] rounded-[5cqw] p-[4.5cqw]" style={{ background: L.ink, color: L.bg, opacity: payIn, transform: `translateY(${(1 - easeOut(payIn)) * 3}cqh)` }}>
        <p className="text-[3.1cqw] font-bold tracking-[0.1em] uppercase opacity-70">What you get back</p>
        <p className="mt-[0.8cqh] text-[4.4cqw] leading-snug font-bold">{TOPIC_PAYOFF[c.topic]}</p>
      </div>
    </div>
  );
}

/** A small "Play" button for a daily card, and the short video it opens. */
export function CardVideo({ card }: { card: CardLike }) {
  const [open, setOpen] = useState(false);
  const tl = useMemo(() => cardTimeline(card), [card]);
  const L = LOOK[card.kind];
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); primeAudio(); setOpen(true); }}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold whitespace-nowrap transition hover:scale-105"
        style={{ background: L.ink, color: L.bg }} aria-label={`Play the video for this card: ${card.title}`}>
        <PlayGlyph size={11} /> Play
      </button>
      {open && <VideoPlayer timeline={tl} bg={L.bg} label={`Video: ${card.title}`} onClose={() => setOpen(false)} render={(t) => <Draw c={card} tl={tl} t={t} />} />}
    </>
  );
}
