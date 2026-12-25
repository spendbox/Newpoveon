"use client";
import { useState } from "react";
import { StroopBoard } from "@/components/brain/boards";
import { ErrorBox, GameResult, GameShell, StartButton, useBrainGame, type GameStart } from "@/components/brain/kit";
import { COLOURS, words, WORDS, type FocusAnswer, type Word } from "@/lib/brain/focus";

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

  const finish = async (answers: FocusAnswer[]) => {
    say("pove", "Done! Working out your score…");
    setPhase("checking");
    const res = await g.finish(answers);
    if (!res) { setPhase("error"); return; }
    say("pove", `${res.note ?? ""}. Your focus score is ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  const begin = async () => {
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    setList(words(s));
    say("me", "Let's go!");
    setPhase("play");
  };

  const again = () => { g.clear(); say("pove", "Again! New words every time."); void begin(); };

  return (
    <GameShell game="focus" history={g.history} icon="target" title="Focus Test" sub="With Pove · about 2 minutes · free to play" msgs={g.msgs} thinking={g.marking} atResult={phase === "result"} playing={!["intro", "result", "error"].includes(phase)} follow={phase}
      foot="A brain game for fun and tracking your own progress, not a medical test. If you're colour-blind, this test may not suit you.">
      {phase === "intro" && (
        <>
          <div className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <span className="text-[32.5px] font-black tracking-wide" style={{ color: COLOURS[0].hex }}>BLUE</span>
            <p className="text-[13px] leading-snug text-muted">Example: the word says blue, but the ink is red. <b className="text-ink">Tap Red.</b></p>
          </div>
          <StartButton onClick={begin} />
        </>
      )}
      {phase === "play" && <StroopBoard key={list.map((w) => w.word).join("")} list={list} onDone={finish} />}
      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); void begin(); }} />}
      {phase === "result" && <GameResult game="focus" name="Focus Test" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}
