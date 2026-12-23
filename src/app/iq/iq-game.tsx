"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { BigButton, ErrorBox, GameResult, GameShell, StartButton, useBrainGame, useKeys, type GameStart } from "@/components/brain/kit";
import { PuzzleCell, PuzzleGrid } from "@/components/brain/puzzle";
import { makePuzzle, PUZZLES, type PuzzleView } from "@/lib/brain/iq";

type Phase = "intro" | "practice" | "loading" | "test" | "checking" | "result" | "error";
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** The IQ Test as a chat with Pove: a practice puzzle, then 20 pattern puzzles that get harder. */
export function IQGame(start: GameStart) {
  const g = useBrainGame("iq", start, (last) => [
    last ? `Welcome back! Your last IQ Test score was ${last}. New puzzles this time.` : "Hi, I'm Pove! This is a pattern puzzle test.",
    "Each puzzle is a grid of shapes with one square missing. Work out how the shapes change along each row, then pick the piece that fits.",
    `${PUZZLES} puzzles that get harder, with 20 minutes in all. Find a quiet spot. Your score is free.`,
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const practice = useMemo(() => makePuzzle("practice-1", 0), []);
  const [practicePick, setPracticePick] = useState<number | null>(null);
  const [list, setList] = useState<PuzzleView[]>([]);
  const [i, setI] = useState(0);
  const [pickNow, setPickNow] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const answers = useRef<number[]>([]);
  const deadline = useRef(0);
  const finished = useRef(false);

  const finish = async () => {
    if (finished.current) return;
    finished.current = true;
    g.say("pove", "All done! Marking your puzzles…");
    setPhase("checking");
    const res = await g.finish(answers.current);
    if (!res) { setPhase("error"); return; }
    g.say("pove", `${res.note ?? ""}. Your score is ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  // The 20-minute clock. When it runs out, anything not answered counts as not right.
  useEffect(() => {
    if (phase !== "test") return;
    const id = setInterval(() => {
      const ms = deadline.current - Date.now();
      setLeft(ms);
      if (ms <= 0) { clearInterval(id); void finish(); }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one clock per test
  }, [phase]);

  const toPractice = () => {
    say("me", "Let's go!");
    say("pove", "First, a practice puzzle. It doesn't count. Look along each row: what changes from left to right?");
    setPracticePick(null);
    setPhase("practice");
  };

  const pickPractice = (n: number) => {
    if (practicePick !== null) return;
    setPracticePick(n);
    if (n === practice.answer) say("pove", "Yes, that's it! Each row follows the same rule, and that piece completes the third row.", "good");
    else say("pove", "Not quite. The green one is right: it's the only piece that continues the pattern along the third row the way the first two rows go.", "miss");
  };

  const begin = async () => {
    finished.current = false;
    answers.current = Array(PUZZLES).fill(-1);
    setPhase("loading");
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    try {
      const r = await fetch("/api/brain/iq", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: g.token() }) });
      const j = (await r.json()) as { puzzles?: PuzzleView[]; limitMin?: number; error?: string };
      if (!j.puzzles?.length) throw new Error(j.error ?? "Couldn't load the puzzles. Please try again.");
      setList(j.puzzles); setI(0); setPickNow(null);
      deadline.current = Date.now() + (j.limitMin ?? 20) * 60_000;
      setLeft((j.limitMin ?? 20) * 60_000);
      g.clear();
      say("pove", "The real test starts now. Take your time on each one; you can't go back. Good luck!");
      setPhase("test");
    } catch (e) { g.setError((e as Error).message); setPhase("error"); }
  };

  const next = (choice: number) => {
    answers.current[i] = choice;
    setPickNow(null);
    if (i + 1 >= list.length) { void finish(); return; }
    setI(i + 1);
  };

  // On a computer: keys 1 to 8 pick a choice, Enter goes on.
  useKeys((e) => {
    const n = "12345678".indexOf(e.key);
    if (phase === "practice") { if (n >= 0) pickPractice(n); else if (e.key === "Enter" && practicePick !== null) void begin(); }
    if (phase === "test") { if (n >= 0) setPickNow(n); else if (e.key === "Enter" && pickNow !== null) next(pickNow); }
  }, phase === "practice" || phase === "test");

  const again = () => { g.clear(); say("pove", "Here we go again, with brand new puzzles."); void begin(); };
  const p = list[i];

  return (
    <GameShell game="iq" history={g.history} icon="grid" title="IQ Test" sub="With Pove · about 15 to 20 minutes · free to play" msgs={g.msgs} thinking={g.marking} atResult={phase === "result"} playing={!["intro", "result", "error"].includes(phase)} follow={`${phase}-${i}-${practicePick}`}
      foot="A puzzle test for fun and tracking your own progress. It is not an official IQ assessment: a real IQ test is given in person by a qualified psychologist.">
      {phase === "intro" && <StartButton onClick={toPractice} />}

      {phase === "practice" && (
        <div className="grid gap-3 rounded-[28px] bg-surface p-4 shadow-[0_2px_4px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.35)]">
          <p className="text-center text-[13px] font-bold tracking-[0.12em] text-muted uppercase">Practice puzzle</p>
          <PuzzleGrid grid={practice.grid} picked={practicePick !== null ? practice.options[practicePick] : null} />
          <Choices options={practice.options} picked={practicePick} right={practicePick !== null ? practice.answer : null} onPick={pickPractice} />
          {practicePick !== null && <BigButton onClick={begin}>Start the real test <Icon name="arrowRight" size={20} strokeWidth={2.4} /></BigButton>}
        </div>
      )}

      {phase === "loading" && <p className="py-6 text-center text-[15px] text-muted">Making your puzzles…</p>}

      {phase === "test" && p && (
        <div className="grid gap-3 rounded-[28px] bg-surface p-4 shadow-[0_2px_4px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.35)]">
          <div className="flex items-center justify-between gap-3 text-[13.5px] font-semibold">
            <span>Puzzle {i + 1} of {list.length}</span>
            <span className={`inline-flex items-center gap-1 tabular-nums ${left < 120_000 ? "text-act-text" : "text-muted"}`}><Icon name="clock" size={15} strokeWidth={2.4} />{mmss(left)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-[var(--ga)] transition-[width] duration-300" style={{ width: `${(i / list.length) * 100}%` }} /></div>
          <PuzzleGrid grid={p.grid} picked={pickNow !== null ? p.options[pickNow] : null} />
          <p className="text-center text-[13.5px] text-muted">Which piece fits the empty square?<span className="hidden md:inline"> Keys 1 to 8, then Enter.</span></p>
          <Choices options={p.options} picked={pickNow} onPick={setPickNow} />
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => next(-1)} className="min-h-[54px] rounded-full bg-surface-2 px-5 text-[15px] font-semibold text-muted">Skip</button>
            <button type="button" onClick={() => pickNow !== null && next(pickNow)} disabled={pickNow === null} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[var(--ga)] shadow-[0_12px_24px_-14px_var(--gd)] text-[16px] font-bold text-white disabled:opacity-40">
              {i + 1 >= list.length ? "Finish" : "Next"} <Icon name="arrowRight" size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      )}

      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); void begin(); }} />}
      {phase === "result" && <GameResult game="iq" name="IQ Test" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}

/** The 8 choices, 4 to a row. After a practice answer, the right one is shown in green. */
function Choices({ options, picked, right = null, onPick }: { options: PuzzleView["options"]; picked: number | null; right?: number | null; onPick: (n: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {options.map((o, n) => {
        const ring = right !== null
          ? n === right ? "ring-[3px] ring-[#1e9e5a]" : n === picked ? "ring-[3px] ring-[#b3261e]" : "opacity-60"
          : n === picked ? "ring-[3px] ring-[var(--ga)] bg-[var(--gs)]" : "";
        return (
          <button key={n} type="button" onClick={() => onPick(n)} aria-label={`Choice ${n + 1}`} aria-pressed={n === picked}
            className={`aspect-square rounded-[14px] border border-line bg-white p-1 shadow-[0_2px_6px_-3px_rgb(0_0_0/.2)] transition active:scale-95 ${ring}`}>
            <PuzzleCell cell={o} />
          </button>
        );
      })}
    </div>
  );
}
