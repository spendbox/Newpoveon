"use client";
/**
 * "Watch how it works": a 35 to 40 second explainer for each tool, drawn live in the browser with
 * a recorded voice (scripts in src/lib/video/tool-scripts.json, recorded by scripts/voice/tools.py).
 */
import { useMemo, useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";
import { PlayGlyph, VideoPlayer, primeAudio } from "@/components/video/player";
import { back, easeOut, layout, prog, readTime, type Line, type Timeline } from "@/lib/video/timeline";
import type { Tool } from "@/lib/tools/registry";
import scripts from "@/lib/video/tool-scripts.json";
import voice from "@/lib/video/tool-voice.json";

type ScriptLine = { scene: string; say: string; show: string };
const SCRIPTS = scripts as Record<string, ScriptLine[]>;
const VOICE = voice as Record<string, { d: number; fp: string }[]>;
const STEPS = ["step1", "step2", "step3"] as const;

export function hasExplainer(slug: string) {
  return !!SCRIPTS[slug];
}

function timelineFor(slug: string): Timeline {
  const lines = SCRIPTS[slug];
  const rec = VOICE[slug] ?? [];
  // Recordings are used when there's one for every line (re-record after changing a script).
  const ok = rec.length === lines.length;
  const L: Line[] = lines.map((ln, i) => ({
    scene: ln.scene, text: ln.say,
    clips: [ok ? { src: `/voice/tools/${slug}/${i}.mp3`, dur: rec[i].d } : { src: null, dur: readTime(ln.say) }],
  }));
  return layout(L, { start: 0.6, tail: 2.2 });
}

const rise = (t: number, s: number, d = 0.5): CSSProperties => {
  const k = easeOut(prog(t, s, s + d));
  return { opacity: k, transform: `translateY(${(1 - k) * 2.5}cqh)` };
};

function Draw({ tool, lines, tl, t }: { tool: Tool; lines: ScriptLine[]; tl: Timeline; t: number }) {
  const S = tl.scenes;
  const at = (k: string) => S[k]?.[0] ?? tl.duration;
  const hookOut = prog(t, at("step1") - 0.3, at("step1") + 0.2);
  const stepsIn = prog(t, at("step1") - 0.2, at("step1") + 0.4);
  const whyIn = prog(t, at("why") - 0.2, at("why") + 0.5);
  const ctaIn = prog(t, at("cta") - 0.2, at("cta") + 0.5);
  const hook = lines.find((l) => l.scene === "hook")!;
  const why = lines.find((l) => l.scene === "why");
  const cta = lines.find((l) => l.scene === "cta");
  const words = hook.show.split(" ");
  const hookEnd = tl.lines[0]?.end ?? 3;
  const current = STEPS.findLast((k) => t >= at(k) - 0.1);
  const pulse = 1 + Math.sin(t * 2.2) * 0.03;

  return (
    <div className="absolute inset-0 overflow-hidden text-left" style={{ background: tool.tint, color: "#161B22" }}>
      {/* soft moving shapes */}
      <div className="absolute -top-[10cqh] -right-[25cqw] h-[60cqw] w-[60cqw] rounded-full opacity-40" style={{ background: tool.ink, filter: "blur(60px)", transform: `translate(${Math.sin(t / 3) * 6}cqw, ${Math.cos(t / 4) * 4}cqh)` }} />
      <div className="absolute -bottom-[15cqh] -left-[20cqw] h-[70cqw] w-[70cqw] rounded-full bg-white opacity-50" style={{ filter: "blur(70px)", transform: `translate(${Math.cos(t / 3.5) * 5}cqw, 0)` }} />

      <div className="absolute -right-[14cqw] bottom-[12cqh] opacity-[.09]" style={{ color: tool.ink, transform: `rotate(${-8 + Math.sin(t / 2) * 4}deg)` }}><Icon name={tool.icon} size={300} strokeWidth={1.8} /></div>
      <div className="absolute top-[4.5cqh] left-[8cqw] flex items-center gap-[2cqw]"><PoveonMark size={20} /><span className="font-display text-[4.2cqw] font-bold">Poveon Tools</span></div>

      {/* 1. The hook */}
      <div className="absolute inset-x-[8cqw] top-[16cqh]" style={{ opacity: 1 - hookOut, transform: `translateY(${-hookOut * 4}cqh)` }}>
        <span className="flex h-[22cqw] w-[22cqw] items-center justify-center rounded-[6cqw]" style={{ background: "#fff", color: tool.ink, transform: `scale(${back(prog(t, 0.1, 0.7)) * pulse})` }}>
          <Icon name={tool.icon} size={44} strokeWidth={2.2} />
        </span>
        <p className="mt-[4cqh] text-[4cqw] font-bold tracking-[0.12em] uppercase" style={{ ...rise(t, 0.3), color: tool.ink }}>{tool.name}</p>
        <h2 className="mt-[1.5cqh] font-display text-[11.5cqw] leading-[1.02] font-bold tracking-[-0.01em]">
          {words.map((w, i) => {
            const s = 0.5 + ((hookEnd - 1) * i) / Math.max(1, words.length);
            const k = back(prog(t, s, s + 0.45));
            return <span key={i} className="inline-block" style={{ opacity: prog(t, s, s + 0.15), transform: `translateY(${(1 - k) * 2}cqh)`, marginRight: "0.22em" }}>{w}</span>;
          })}
        </h2>
      </div>

      {/* 2. How it works: three steps, the current one lit up */}
      <div className="absolute inset-x-[8cqw] top-[14cqh]" style={{ opacity: stepsIn * (1 - whyIn), transform: `translateY(${(1 - easeOut(stepsIn)) * 4 - whyIn * 4}cqh)` }}>
        <p className="text-[4cqw] font-bold tracking-[0.12em] uppercase" style={{ color: tool.ink }}>How it works</p>
        <ol className="mt-[3cqh] flex flex-col gap-[2.2cqh]">
          {STEPS.map((k, i) => {
            const line = lines.find((l) => l.scene === k);
            if (!line) return null;
            const inK = easeOut(prog(t, at(k) - 0.2, at(k) + 0.4));
            const lit = current === k;
            return (
              <li key={k} className="flex items-center gap-[4cqw] rounded-[5cqw] p-[4cqw] transition-colors duration-500"
                style={{ opacity: inK * (lit ? 1 : 0.55), transform: `translateX(${(1 - inK) * 8}cqw) scale(${lit ? 1 : 0.97})`, background: lit ? "#fff" : "rgba(255,255,255,.45)", boxShadow: lit ? "0 2cqh 5cqh rgba(16,34,29,.12)" : "none" }}>
                <span className="flex h-[11cqw] w-[11cqw] shrink-0 items-center justify-center rounded-full font-display text-[5.5cqw] font-bold text-white" style={{ background: tool.ink }}>{i + 1}</span>
                <span className="text-[5.6cqw] leading-tight font-bold">{line.show}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 3. Why it works */}
      {why && (
        <div className="absolute inset-x-[8cqw] top-[18cqh]" style={{ opacity: whyIn * (1 - ctaIn), transform: `translateY(${(1 - easeOut(whyIn)) * 4 - ctaIn * 4}cqh)` }}>
          <div className="rounded-[6cqw] bg-[#161B22] p-[6cqw] text-white">
            <p className="flex items-center gap-[2cqw] text-[3.6cqw] font-bold tracking-[0.12em] text-[#8FD3BF] uppercase"><Icon name="shield" size={16} strokeWidth={2.4} />Why it works</p>
            <p className="mt-[2cqh] font-display text-[7.4cqw] leading-[1.1] font-bold">{why.show}</p>
            <p className="mt-[2.5cqh] text-[3.4cqw] leading-snug text-white/60">{tool.source}</p>
          </div>
        </div>
      )}

      {/* 4. Start */}
      {cta && (
        <div className="absolute inset-x-[8cqw] top-[20cqh] flex flex-col items-center text-center" style={{ opacity: ctaIn, transform: `translateY(${(1 - easeOut(ctaIn)) * 4}cqh)` }}>
          <span className="flex h-[26cqw] w-[26cqw] items-center justify-center rounded-full bg-white" style={{ color: tool.ink, transform: `scale(${pulse})` }}><Icon name={tool.icon} size={52} strokeWidth={2.2} /></span>
          <h2 className="mt-[4cqh] font-display text-[11cqw] leading-[1.02] font-bold">{cta.show}</h2>
          <p className="mt-[2cqh] text-[4.6cqw] font-semibold opacity-75">{tool.name} · {tool.time}</p>
        </div>
      )}
    </div>
  );
}

/** The "Watch how it works" button under a tool's name, and the video it opens. */
export function ToolVideo({ tool, onEnded, label = "Watch how it works" }: { tool: Tool; onEnded?: () => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const lines = SCRIPTS[tool.slug];
  const tl = useMemo(() => (lines ? timelineFor(tool.slug) : null), [lines, tool.slug]);
  if (!lines || !tl) return null;
  const secs = Math.round(tl.duration);
  return (
    <>
      <button type="button" onClick={() => { primeAudio(); setOpen(true); }}
        className="group mt-3 inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-ink py-1.5 pr-4 pl-1.5 text-[13px] font-semibold text-white transition hover:bg-[#161B22] active:scale-[.98]">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFD166] text-ink transition-transform group-hover:scale-105"><PlayGlyph size={13} /></span>
        {label} <span className="font-normal text-white/60">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
      </button>
      {open && <VideoPlayer timeline={tl} bg={tool.tint} label={`How ${tool.name} works`} onClose={() => setOpen(false)} onEnded={onEnded} render={(t) => <Draw tool={tool} lines={lines} tl={tl} t={t} />} />}
    </>
  );
}
