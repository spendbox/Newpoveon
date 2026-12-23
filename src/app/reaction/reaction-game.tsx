"use client";
import { useState } from "react";
import { ReactionPad } from "@/components/brain/boards";
import { ErrorBox, GameResult, GameShell, StartButton, useBrainGame, type GameStart } from "@/components/brain/kit";
import { TAPS } from "@/lib/brain/reaction";

type Phase = "intro" | "play" | "checking" | "result" | "error";

/** Reaction Time as a chat with Pove: tap the box the moment it turns green, five times. */
export function ReactionGame(start: GameStart) {
  const g = useBrainGame("reaction", start, (last) => [
    last ? `Welcome back! Your last reaction score was ${last}. Ready to beat it?` : "Hi, I'm Pove! Let's see how fast you react.",
    "When the box turns green, tap it as fast as you can. Don't tap before it turns green!",
    "5 taps, about a minute. Your score is free.",
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const [seed, setSeed] = useState("");

  const begin = async () => {
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    setSeed(s);
    say("me", "Let's go!");
    setPhase("play");
  };

  const finish = async (times: number[], early: number) => {
    say("pove", "Done! Working out your score…");
    setPhase("checking");
    const res = await g.finish({ times, early });
    if (!res) { setPhase("error"); return; }
    say("pove", `${res.note ?? ""}. That's a score of ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  const again = () => { g.clear(); say("pove", "Again! The waits are different every time, so no guessing."); void begin(); };

  return (
    <GameShell game="reaction" history={g.history} icon="clock" title="Reaction Time" sub="With Pove · about 1 minute · free to play" msgs={g.msgs} thinking={g.marking} atResult={phase === "result"} playing={!["intro", "result", "error"].includes(phase)} follow={phase}
      foot="A brain game for fun and tracking your own progress, not a medical test. Phones differ a little in speed, so compare scores on the same phone.">
      {phase === "intro" && <StartButton onClick={begin} />}
      {phase === "play" && <ReactionPad key={seed} seed={seed} taps={TAPS} onDone={finish} />}
      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); void begin(); }} />}
      {phase === "result" && <GameResult game="reaction" name="Reaction Time" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}
