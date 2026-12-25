"use client";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Hint } from "@/components/tools/ui";

const TRACKS: { id: string; name: string; sub: string; icon: IconName; color: string }[] = [
  { id: "traffic", name: "Traffic reset", sub: "Slow breathing for when you're stuck and boiling.", icon: "car", color: "#4B3FC2" },
  { id: "arrive", name: "Arrive calm", sub: "Three sighs and one good thought, before you get out.", icon: "location", color: "#136F58" },
  { id: "unclench", name: "Unclench at the wheel", sub: "Hands, shoulders, jaw, face, belly. Let it all go.", icon: "user", color: "#C2410C" },
];

interface Meta { duration: number; captions: { t: number; text: string }[] }

export function GoSlow() {
  const [id, setId] = useState<string | null>(null);
  const [meta, setMeta] = useState<Record<string, Meta>>({});
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    TRACKS.forEach((tr) => fetch(`/audio/tools/${tr.id}.json`).then((r) => r.json()).then((m: Meta) => setMeta((x) => ({ ...x, [tr.id]: m }))).catch(() => {}));
  }, []);

  const pick = (next: string) => {
    const a = audio.current!;
    if (id === next) { if (a.paused) void a.play(); else a.pause(); return; }
    setId(next); setT(0);
    a.src = `/audio/tools/${next}.mp3`;
    void a.play();
  };

  const m = id ? meta[id] : undefined;
  const cap = m?.captions.filter((c) => c.t <= t + 0.2).at(-1);
  const track = TRACKS.find((x) => x.id === id);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-4">
      <audio ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} preload="none" />
      <div className="rounded-[var(--radius-xl)] bg-[#17163A] p-5 text-white">
        {track ? (
          <>
            <p className="text-[12.5px] font-semibold tracking-[0.06em] text-white/60 uppercase">Now playing</p>
            <h2 className="mt-1 text-[22.5px] font-bold text-white">{track.name}</h2>
            <p className="mt-4 min-h-[84px] text-[17.5px] leading-7 font-medium text-white/90" aria-live="polite">{cap?.text ?? "…"}</p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#A99FFF]" style={{ width: `${m ? (t / m.duration) * 100 : 0}%` }} /></div>
            <div className="mt-2 flex justify-between text-[12px] text-white/60 tabular"><span>{fmt(t)}</span><span>{m ? fmt(m.duration) : ""}</span></div>
            <button type="button" onClick={() => pick(track.id)} aria-label={playing ? "Pause" : "Play"} className="mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#17163A] active:scale-95"><Icon name={playing ? "pause" : "play"} size={28} strokeWidth={2.4} /></button>
          </>
        ) : (
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10"><Icon name="car" size={28} strokeWidth={2} /></span>
            <p className="text-[15px] leading-6 text-white/85">Eyes stay open and on the road. Plug in or use your car speaker, then pick a track.</p>
          </div>
        )}
      </div>
      <ul className="flex flex-col gap-2.5">
        {TRACKS.map((tr) => {
          const on = tr.id === id;
          return (
            <li key={tr.id}>
              <button type="button" onClick={() => pick(tr.id)} className={`flex w-full items-center gap-4 rounded-[var(--radius-xl)] border p-4 text-left transition active:scale-[.99] ${on ? "border-[#4B3FC2] bg-lavender-soft" : "border-line bg-surface hover:border-line-strong"}`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white" style={{ background: tr.color }}><Icon name={on && playing ? "pause" : "play"} size={20} strokeWidth={2.4} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-bold">{tr.name}</span><span className="block text-[13px] leading-snug text-muted">{tr.sub}</span></span>
                <span className="text-[12.5px] font-semibold text-subtle tabular">{meta[tr.id] ? fmt(meta[tr.id].duration) : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Hint icon="warning" title="Safety first">Only listen when you can do so safely. Never close your eyes while driving. If you feel faint or have chest pain, pull over and call 112.</Hint>
    </div>
  );
}
