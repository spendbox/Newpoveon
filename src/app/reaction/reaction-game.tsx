"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ErrorBox, GameResult, GameShell, StartButton, useBrainGame, wait, type GameStart } from "@/components/brain/kit";
import { delay, MAX_MS, MIN_MS, TAPS } from "@/lib/brain/reaction";

type Phase = "intro" | "play" | "checking" | "result" | "error";
type Box = { k: "ready" } | { k: "wait" } | { k: "go" } | { k: "early" } | { k: "slow" } | { k: "time"; ms: number };

/** Reaction Time as a chat with Pove: tap the box the moment it turns green, five times. */
export function ReactionGame(start: GameStart) {
  const g = useBrainGame("reaction", start, (last) => [
    last ? `Welcome back! Your last reaction score was ${last}. Ready to beat it?` : "Hi, I'm Pove! Let's see how fast you react.",
    "When the box turns green, tap it as fast as you can. Don't tap before it turns green!",
    "5 taps, about a minute. Your score is free.",
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const [box, setBox] = useState<Box>({ k: "ready" });
  const [times, setTimes] = useState<number[]>([]);
  const seed = useRef("");
  const attempt = useRef(0);
  const early = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t0 = useRef(0);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // Start the clock on the frame the green box is drawn, not when it was asked for.
  useLayoutEffect(() => {
    if (box.k !== "go") return;
    t0.current = 0;
    const id = requestAnimationFrame(() => { t0.current = performance.now(); });
    return () => cancelAnimationFrame(id);
  }, [box.k]);

  const begin = async () => {
    attempt.current = 0; early.current = 0; setTimes([]);
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    seed.current = s;
    say("me", "Let's go!");
    setBox({ k: "ready" });
    setPhase("play");
  };

  const arm = () => {
    setBox({ k: "wait" });
    timer.current = setTimeout(() => setBox({ k: "go" }), delay(seed.current, attempt.current++));
  };

  const tap = (e: React.PointerEvent) => {
    e.preventDefault();
    const now = e.timeStamp; // when the finger touched, on the same clock as performance.now()
    if (box.k === "wait" || (box.k === "go" && !t0.current)) {
      if (timer.current) clearTimeout(timer.current);
      early.current++;
      setBox({ k: "early" });
      return;
    }
    if (box.k === "go") {
      const ms = Math.round(now - t0.current);
      if (ms < MIN_MS) { early.current++; setBox({ k: "early" }); return; }
      if (ms > MAX_MS) { setBox({ k: "slow" }); return; }
      const t = [...times, ms];
      setTimes(t);
      setBox({ k: "time", ms });
      if (t.length === TAPS) void finish(t);
      return;
    }
    if (times.length < TAPS) arm(); // ready, early, slow or a shown time: tap to go (again)
  };

  const finish = async (t: number[]) => {
    await wait(700);
    say("pove", "Done! Working out your score…");
    setPhase("checking");
    const res = await g.finish({ times: t, early: Math.min(30, early.current) });
    if (!res) { setPhase("error"); return; }
    say("pove", `${res.note ?? ""}. That's a score of ${res.score}: ${res.band.toLowerCase()}.`);
    setPhase("result");
  };

  const again = () => { g.clear(); say("pove", "Again! The waits are different every time, so no guessing."); begin(); };

  const look = {
    ready: { bg: "bg-[#0f2b24]", big: "Tap to start", small: `Tap ${TAPS} times, each time it turns green` },
    wait: { bg: "bg-[#b3261e]", big: "Wait for green…", small: "Don't tap yet" },
    go: { bg: "bg-[#1e9e5a]", big: "TAP!", small: "" },
    early: { bg: "bg-[#e0a100]", big: "Too soon!", small: "Wait for green. Tap to try that one again." },
    slow: { bg: "bg-[#0f2b24]", big: "Missed it", small: "That one took too long. Tap to redo it." },
    time: { bg: "bg-[#0f2b24]", big: box.k === "time" ? `${box.ms} ms` : "", small: times.length < TAPS ? `${TAPS - times.length} to go · tap to continue` : "All done!" },
  }[box.k];

  return (
    <GameShell icon="clock" title="Reaction Time" sub="With Pove · about 1 minute · free to play" msgs={g.msgs} follow={phase}
      foot="A brain game for fun and tracking your own progress, not a medical test. Phones differ a little in speed, so compare scores on the same phone.">
      {phase === "intro" && <StartButton onClick={begin} />}
      {phase === "play" && (
        <div className="grid gap-3">
          <button type="button" onPointerDown={tap} onContextMenu={(e) => e.preventDefault()} aria-live="assertive"
            className={`grid h-[min(52vh,380px)] w-full touch-none select-none place-items-center rounded-[var(--radius-xl)] text-white shadow-[var(--shadow-md)] [-webkit-tap-highlight-color:transparent] ${look.bg}`}>
            <span className="grid gap-2 px-6 text-center">
              <span className={`font-bold tabular-nums ${box.k === "go" ? "text-[72px]" : "text-[40px]"} leading-none`}>{look.big}</span>
              {look.small && <span className="text-[15px] text-white/85">{look.small}</span>}
            </span>
          </button>
          <div className="flex justify-center gap-2" aria-label="Your taps">
            {Array.from({ length: TAPS }, (_, i) => (
              <span key={i} className={`min-w-[58px] rounded-full px-2 py-1.5 text-center text-[13px] font-semibold tabular-nums ${times[i] ? "bg-primary-soft text-[#136f58]" : "bg-surface-2 text-subtle"}`}>{times[i] ? `${times[i]}` : i + 1}</span>
            ))}
          </div>
        </div>
      )}
      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); begin(); }} />}
      {phase === "result" && <GameResult game="reaction" name="Reaction Time" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}
