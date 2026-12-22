"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ErrorBox, GameResult, GameShell, StartButton, useBrainGame, wait, type GameStart } from "@/components/brain/kit";
import { COLOURS, GAP_MS, LIMIT_MS, words, WORDS, type FocusAnswer, type Word } from "@/lib/brain/focus";

type Phase = "intro" | "play" | "checking" | "result" | "error";

/** The Focus Test (Stroop) as a chat with Pove: tap the colour of the ink, not what the word says. */
export function FocusGame(start: GameStart) {
  const g = useBrainGame("focus", start, (last) => [
    last ? `Welcome back! Your last focus score was ${last}. Let's see if you can beat it.` : "Hi, I'm Pove! This one tests your focus.",
    "A colour word will appear in coloured ink. Tap the colour of the INK, not what the word says.",
    `${WORDS} words, about 2 minutes. Be quick, but try not to make mistakes.`,
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const [list, setList] = useState<Word[]>([]);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<"right" | "wrong" | null>(null);
  const answers = useRef<FocusAnswer[]>([]);
  const t0 = useRef(0);
  const limit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locked = useRef(true);

  const finish = async () => {
    say("pove", "Done! Working out your score…");
    setPhase("checking");
    const res = await g.finish(answers.current);
    if (!res) { setPhase("error"); return; }
    say("pove", `${res.note ?? ""}. Your focus score is ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  const answer = async (c: number, at = 0) => {
    if (locked.current) return;
    const ms = c === -1 ? LIMIT_MS : Math.round(at - t0.current);
    if (c !== -1 && ms < 100) return; // a stray tap from the last word
    locked.current = true;
    if (limit.current) clearTimeout(limit.current);
    answers.current.push({ c, ms: Math.min(ms, LIMIT_MS) });
    setFlash(c === list[i].ink ? "right" : "wrong");
    await wait(160);
    setVisible(false); setFlash(null);
    if (answers.current.length === WORDS) { void finish(); return; }
    await wait(GAP_MS);
    setI((n) => n + 1);
    setVisible(true);
  };

  useEffect(() => () => { if (limit.current) clearTimeout(limit.current); }, []);
  // The clock starts on the frame the word is drawn. No answer within the time limit counts as a miss.
  useLayoutEffect(() => {
    if (!visible) return;
    const id = requestAnimationFrame(() => {
      t0.current = performance.now();
      locked.current = false;
      limit.current = setTimeout(() => answer(-1), LIMIT_MS);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per word
  }, [visible, i]);

  const begin = async () => {
    answers.current = [];
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    setList(words(s)); setI(0); setVisible(false); setFlash(null);
    say("me", "Let's go!");
    setPhase("play");
    await wait(900);
    setVisible(true);
  };

  const again = () => { g.clear(); say("pove", "Again! New words every time."); begin(); };
  const w = list[i];

  return (
    <GameShell icon="target" title="Focus Test" sub="With Pove · about 2 minutes · free to play" msgs={g.msgs} follow={phase}
      foot="A brain game for fun and tracking your own progress, not a medical test. If you're colour-blind, this test may not suit you.">
      {phase === "intro" && (
        <>
          <div className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <span className="text-[34px] font-black tracking-wide" style={{ color: COLOURS[0].hex }}>BLUE</span>
            <p className="text-[14px] leading-snug text-muted">Example: the word says blue, but the ink is red. <b className="text-ink">Tap Red.</b></p>
          </div>
          <StartButton onClick={begin} />
        </>
      )}
      {phase === "play" && (
        <div className="grid gap-3 rounded-[var(--radius-xl)] border border-line bg-surface p-4 shadow-[var(--shadow-md)]">
          <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
            <span>Word {Math.min(i + 1, WORDS)} of {WORDS}</span>
            <span className="h-1.5 w-32 overflow-hidden rounded-full bg-line"><span className="block h-full bg-[#136f58] transition-[width]" style={{ width: `${(i / WORDS) * 100}%` }} /></span>
          </div>
          <div className={`grid h-40 place-items-center rounded-[var(--radius-lg)] border-2 bg-white transition-colors ${flash === "right" ? "border-[#1e9e5a]" : flash === "wrong" ? "border-[#b3261e]" : "border-transparent"}`}>
            {visible && w && <span className="text-[52px] font-black tracking-wide select-none" style={{ color: COLOURS[w.ink].hex }}>{COLOURS[w.word].name.toUpperCase()}</span>}
            {!visible && <span className="text-[28px] text-subtle">+</span>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {COLOURS.map((c, n) => (
              <button key={c.name} type="button" onPointerDown={(e) => { e.preventDefault(); void answer(n, e.timeStamp); }}
                className={`min-h-[64px] touch-none rounded-[var(--radius-md)] text-[19px] font-bold select-none active:scale-95 [-webkit-tap-highlight-color:transparent] ${n === 3 ? "text-ink" : "text-white"}`} style={{ background: c.hex }}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); begin(); }} />}
      {phase === "result" && <GameResult game="focus" name="Focus Test" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}
