"use client";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { BigButton, ErrorBox, GameResult, GameShell, StartButton, useBrainGame, wait, type GameStart } from "@/components/brain/kit";
import { expected, GRID, MEMORY_PARTS, nextStep, PART, sequence, type MemoryPart, type Trial } from "@/lib/brain/memory";

type Phase = "intro" | "ready" | "show" | "answer" | "checking" | "result" | "error";

const INTRO: Record<MemoryPart, string[]> = {
  forward: ["Round 1 of 3: numbers.", "I'll show you some numbers, one at a time. Then type them in the same order."],
  backward: ["Round 2 of 3: numbers backward.", "Same again, but this time type them in reverse order. If you see 1 2 3, type 3 2 1."],
  tiles: ["Round 3 of 3: tiles.", "Squares will light up one at a time. Tap them in the same order."],
};

/** The Memory Test as a chat with Pove: three short rounds, then the score. */
export function MemoryGame(start: GameStart) {
  const g = useBrainGame("memory", start, (last) => [
    last ? `Welcome back! Your last memory score was ${last}. Let's see if you can beat it.` : "Hi, I'm Pove! Let's see how good your memory is.",
    "3 short rounds, about 5 minutes. Find a quiet spot. Your score is free.",
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const [part, setPart] = useState<MemoryPart>("forward");
  const [step, setStep] = useState<{ length: number; attempt: number } | null>(null);
  const [showing, setShowing] = useState<number | null>(null); // the digit or tile lit now
  const [typed, setTyped] = useState<number[]>([]);
  const seed = useRef("");
  const answers = useRef<Record<MemoryPart, number[][]>>({ forward: [], backward: [], tiles: [] });
  const trials = useRef<Record<MemoryPart, Trial[]>>({ forward: [], backward: [], tiles: [] });

  const begin = async () => {
    answers.current = { forward: [], backward: [], tiles: [] };
    trials.current = { forward: [], backward: [], tiles: [] };
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    seed.current = s;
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
    if (!step) return;
    const seq = sequence(seed.current, part, step.length, step.attempt);
    setPhase("show"); setTyped([]);
    await wait(500);
    for (const v of seq) {
      setShowing(v); await wait(PART[part].showMs);
      setShowing(null); await wait(PART[part].gapMs);
    }
    setPhase("answer");
  };

  const submit = async (ans: number[]) => {
    if (!step) return;
    const want = expected(part, sequence(seed.current, part, step.length, step.attempt));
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
    const res = await g.finish(answers.current);
    if (!res) { setPhase("error"); return; }
    say("pove", `Your memory score is ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  const again = () => { g.clear(); say("pove", "Let's go again! New numbers and tiles every time."); begin(); };

  return (
    <GameShell icon="mind" title="Memory Test" sub="With Pove · about 5 minutes · free to play" msgs={g.msgs} follow={phase}
      foot="A brain game for fun and tracking your own progress, not a medical test. Worried about your memory? Talk to a doctor.">
      {phase === "intro" && <StartButton onClick={begin} />}
      {phase === "ready" && step && (
        <BigButton onClick={showSequence}>{step.length === PART[part].start && step.attempt === 0 ? "I'm ready" : "Next"} · {step.length} {part === "tiles" ? "tiles" : "numbers"}</BigButton>
      )}
      {(phase === "show" || phase === "answer") && step && (part === "tiles"
        ? <TileBoard key={`${step.length}-${step.attempt}`} lit={showing} canTap={phase === "answer"} need={step.length} onDone={submit} />
        : <NumberPad shown={showing} showing={phase === "show"} need={step.length} backward={part === "backward"} typed={typed} setTyped={setTyped} onDone={submit} />)}
      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); begin(); }} />}
      {phase === "result" && <GameResult game="memory" name="Memory Test" g={g} onPlayAgain={again} />}
    </GameShell>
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
