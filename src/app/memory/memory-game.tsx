"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { ResultCard } from "@/components/brain/result-card";
import { expected, GRID, MEMORY_PARTS, nextStep, PART, sequence, type MemoryPart, type Trial } from "@/lib/brain/memory";
import type { PlayResult } from "@/lib/brain/types";

type Msg = { id: number; from: "pove" | "me"; text: string; tone?: "good" | "miss" };
type Phase = "intro" | "ready" | "show" | "answer" | "checking" | "result" | "error";

const INTRO: Record<MemoryPart, string[]> = {
  forward: ["Round 1 of 3: numbers.", "I'll show you some numbers, one at a time. Then type them in the same order."],
  backward: ["Round 2 of 3: numbers backward.", "Same again, but this time type them in reverse order. If you see 1 2 3, type 3 2 1."],
  tiles: ["Round 3 of 3: tiles.", "Squares will light up one at a time. Tap them in the same order."],
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The Memory Test as a chat with Pove: three short rounds, then the score. */
export function MemoryGame({ initial, price, guest: guestStart, history: historyStart }: {
  initial: PlayResult | null; price: number; guest: boolean; history: { score: number; at: string }[];
}) {
  const reduce = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (initial) return [];
    const last = historyStart[historyStart.length - 1];
    return [
      { id: -2, from: "pove", text: last ? `Welcome back! Your last memory score was ${last.score}. Let's see if you can beat it.` : "Hi, I'm Pove! Let's see how good your memory is." },
      { id: -1, from: "pove", text: "3 short rounds, about 5 minutes. Find a quiet spot. Your score is free." },
    ];
  });
  const [phase, setPhase] = useState<Phase>(initial ? "result" : "intro");
  const [part, setPart] = useState<MemoryPart>("forward");
  const [step, setStep] = useState<{ length: number; attempt: number } | null>(null);
  const [showing, setShowing] = useState<number | null>(null); // the digit or tile lit now
  const [typed, setTyped] = useState<number[]>([]);
  const [result, setResult] = useState<PlayResult | null>(initial);
  const [history, setHistory] = useState(historyStart);
  const [meta, setMeta] = useState({ guest: guestStart, saved: true, price });
  const [error, setError] = useState("");
  const play = useRef<{ token: string; seed: string } | null>(null);
  const answers = useRef<Record<MemoryPart, number[][]>>({ forward: [], backward: [], tiles: [] });
  const trials = useRef<Record<MemoryPart, Trial[]>>({ forward: [], backward: [], tiles: [] });
  const nid = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  const say = useCallback((from: Msg["from"], text: string, tone?: Msg["tone"]) => setMsgs((m) => [...m.slice(-24), { id: nid.current++, from, text, tone }]), []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" }); }, [msgs, phase, reduce]);


  const begin = async () => {
    setError(""); setResult(null);
    answers.current = { forward: [], backward: [], tiles: [] };
    trials.current = { forward: [], backward: [], tiles: [] };
    try {
      const r = await fetch("/api/brain/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ game: "memory" }) });
      const j = (await r.json()) as { token?: string; seed?: string; error?: string };
      if (!j.token || !j.seed) throw new Error(j.error ?? "Couldn't start. Please try again.");
      play.current = { token: j.token, seed: j.seed };
    } catch (e) { setError((e as Error).message); setPhase("error"); return; }
    say("me", "Let's go!");
    startPart("forward");
  };

  const startPart = (p: MemoryPart) => {
    setPart(p);
    setStep(nextStep(p, []));
    INTRO[p].forEach((l) => say("pove", l));
    setPhase("ready");
  };

  const showSequence = async () => {
    if (!play.current || !step) return;
    const seq = sequence(play.current.seed, part, step.length, step.attempt);
    setPhase("show"); setTyped([]);
    await wait(500);
    for (const v of seq) {
      setShowing(v); await wait(PART[part].showMs);
      setShowing(null); await wait(PART[part].gapMs);
    }
    setPhase("answer");
  };

  const submit = async (ans: number[]) => {
    if (!play.current || !step) return;
    const want = expected(part, sequence(play.current.seed, part, step.length, step.attempt));
    const correct = want.length === ans.length && want.every((v, i) => v === ans[i]);
    answers.current[part].push(ans);
    trials.current[part].push({ ...step, correct });
    say("me", part === "tiles" ? `${ans.length} tiles tapped` : ans.join(" "));
    const next = nextStep(part, trials.current[part]);
    setPhase("checking");
    await wait(350);
    if (correct) say("pove", next ? `Correct! Next: ${next.length} ${part === "tiles" ? "tiles" : "numbers"}.` : "Correct! That's the longest one. Round done.", "good");
    else if (next) say("pove", `Not quite. It was ${part === "tiles" ? "a different order" : want.join(" ")}. One more try at ${next.length}.`, "miss");
    else say("pove", `Not quite. It was ${part === "tiles" ? "a different order" : want.join(" ")}. That's the end of this round.`, "miss");
    if (next) { setStep(next); setPhase("ready"); return; }
    const i = MEMORY_PARTS.indexOf(part);
    if (i < MEMORY_PARTS.length - 1) { await wait(500); startPart(MEMORY_PARTS[i + 1]); return; }
    finish();
  };

  const finish = async () => {
    say("pove", "All done! Working out your score…");
    setPhase("checking");
    try {
      const r = await fetch("/api/brain/finish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: play.current?.token, answers: answers.current }) });
      const j = (await r.json()) as { result?: PlayResult; price?: number; saved?: boolean; guest?: boolean; error?: string };
      if (!j.result) throw new Error(j.error ?? "Couldn't work out your score. Please try again.");
      setResult(j.result);
      setMeta({ guest: j.guest ?? true, saved: j.saved ?? false, price: j.price ?? price });
      setHistory((h) => [...h, { score: j.result!.score, at: j.result!.createdAt }]);
      say("pove", `Your memory score is ${j.result.score}: ${j.result.band.toLowerCase()}.`);
      setPhase("result");
    } catch (e) { setError((e as Error).message); setPhase("error"); }
  };

  const again = () => { setMsgs([]); say("pove", "Let's go again! New numbers and tiles every time."); begin(); };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 px-4 pt-4 pb-10">
      <header className="flex items-center gap-3 pb-1">
        <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-[#136f58]"><Icon name="mind" size={22} strokeWidth={2.2} /></span>
        <div><h1 className="text-[20px] leading-tight font-bold">Memory Test</h1><p className="text-[13px] text-muted">With Pove · about 5 minutes · free to play</p></div>
      </header>

      <div className="flex flex-col gap-2" aria-live="polite">
        <AnimatePresence initial={false}>
          {msgs.map((m, i) => {
            const firstOfGroup = i === 0 || msgs[i - 1].from !== m.from;
            return m.from === "pove" ? (
              <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-end gap-2">
                <span className="w-9 shrink-0">{firstOfGroup && <Pove size={36} happy={m.tone === "good"} />}</span>
                <p className={`max-w-[85%] rounded-[18px] rounded-bl-[6px] px-4 py-2.5 text-[15px] leading-snug ${m.tone === "good" ? "bg-primary-soft" : m.tone === "miss" ? "bg-[#fff4e5]" : "bg-surface-2"}`}>{m.text}</p>
              </motion.div>
            ) : (
              <motion.p key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[80%] rounded-[18px] rounded-br-[6px] bg-ink px-4 py-2.5 font-mono text-[15px] tracking-wider text-white">{m.text}</motion.p>
            );
          })}
        </AnimatePresence>
      </div>

      {phase === "intro" && (
        <button type="button" onClick={begin} className="mt-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-ink text-[17px] font-bold text-white">Start the test <Icon name="arrowRight" size={20} strokeWidth={2.4} /></button>
      )}

      {phase === "ready" && step && (
        <button type="button" onClick={showSequence} className="mt-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-ink text-[17px] font-bold text-white">
          {step.length === PART[part].start && step.attempt === 0 ? "I'm ready" : "Next"} · {step.length} {part === "tiles" ? "tiles" : "numbers"}
        </button>
      )}

      {(phase === "show" || phase === "answer") && step && (part === "tiles"
        ? <TileBoard key={`${step.length}-${step.attempt}`} lit={showing} canTap={phase === "answer"} need={step.length} onDone={submit} />
        : <NumberPad shown={showing} showing={phase === "show"} need={step.length} backward={part === "backward"} typed={typed} setTyped={setTyped} onDone={submit} />)}

      {phase === "error" && (
        <div className="rounded-[var(--radius-lg)] bg-act-bg p-4 text-[15px] text-act-text">
          <p className="font-semibold">{error}</p>
          <button type="button" onClick={() => { setMsgs([]); begin(); }} className="mt-3 inline-flex min-h-[46px] items-center rounded-full bg-ink px-5 font-bold text-white">Start again</button>
        </div>
      )}

      {phase === "result" && result && (
        <ResultCard gameName="Memory Test" game="memory" result={result} history={history} price={meta.price} guest={meta.guest} saved={meta.saved} onPlayAgain={again} />
      )}

      <p className="mt-4 text-center text-[12.5px] leading-snug text-subtle">A brain game for fun and tracking your own progress, not a medical test. Worried about your memory? Talk to a doctor.</p>
      <div ref={end} />
    </div>
  );
}

/** Numbers appear in a big box, then an on-screen keypad (no phone keyboard popping up). Sends when all are typed. */
function NumberPad({ shown, showing, need, backward, typed, setTyped, onDone }: {
  shown: number | null; showing: boolean; need: number; backward: boolean; typed: number[]; setTyped: (t: number[]) => void; onDone: (a: number[]) => void;
}) {
  const press = (d: number) => {
    if (showing || typed.length >= need) return;
    const t = [...typed, d];
    setTyped(t);
    if (t.length === need) setTimeout(() => onDone(t), 180);
  };
  return (
    <div className="grid gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 shadow-[var(--shadow-md)]">
      <div className="grid h-28 place-items-center rounded-[var(--radius-lg)] bg-[#0f2b24] text-white">
        {showing
          ? <span key={String(shown)} className="text-[64px] leading-none font-bold tabular-nums">{shown ?? ""}</span>
          : <div className="text-center"><p className="text-[13px] text-white/70">{backward ? "Type them in reverse order" : "Type them in the same order"}</p>
              <p className="mt-1 font-mono text-[30px] tracking-[0.3em]">{Array.from({ length: need }, (_, i) => (i < typed.length ? typed[i] : "·")).join("")}</p></div>}
      </div>
      <div className={`grid grid-cols-3 gap-2 ${showing ? "opacity-40" : ""}`}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <Key key={d} onClick={() => press(d)} disabled={showing}>{d}</Key>)}
        <Key onClick={() => setTyped(typed.slice(0, -1))} disabled={showing || !typed.length} aria-label="Delete"><Icon name="arrowLeft" size={22} strokeWidth={2.4} /></Key>
        <Key onClick={() => press(0)} disabled={showing}>0</Key>
        <span />
      </div>
    </div>
  );
}

function Key({ children, ...rest }: React.ComponentProps<"button">) {
  return <button type="button" {...rest} className="grid min-h-[58px] place-items-center rounded-[var(--radius-md)] bg-surface-2 text-[24px] font-semibold active:scale-95 active:bg-primary-soft disabled:active:scale-100">{children}</button>;
}

/** A 4 × 4 board: tiles light up in turn, then you tap them in the same order. */
function TileBoard({ lit, canTap, need, onDone }: { lit: number | null; canTap: boolean; need: number; onDone: (a: number[]) => void }) {
  const [taps, setTaps] = useState<number[]>([]);
  const [flash, setFlash] = useState<number | null>(null);
  const tap = (i: number) => {
    if (!canTap || taps.length >= need) return;
    const t = [...taps, i];
    setTaps(t); setFlash(i);
    setTimeout(() => setFlash(null), 180);
    if (t.length === need) setTimeout(() => onDone(t), 250);
  };
  return (
    <div className="grid gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 shadow-[var(--shadow-md)]">
      <p className="text-center text-[14px] font-semibold text-muted">{canTap ? `Tap them in order: ${taps.length} of ${need}` : "Watch the tiles…"}</p>
      <div className="mx-auto grid w-full max-w-[340px] gap-2" style={{ gridTemplateColumns: `repeat(${GRID}, minmax(0, 1fr))` }}>
        {Array.from({ length: GRID * GRID }, (_, i) => (
          <button key={i} type="button" onClick={() => tap(i)} disabled={!canTap} aria-label={`Tile ${i + 1}`}
            className={`aspect-square rounded-[14px] transition-colors duration-100 ${lit === i ? "bg-[#f2c94c] shadow-[0_0_0_4px_rgba(242,201,76,0.35)]" : flash === i ? "bg-[#136f58]" : taps.includes(i) ? "bg-[#cfe6dd]" : "bg-[#0f2b24]"}`} />
        ))}
      </div>
    </div>
  );
}
