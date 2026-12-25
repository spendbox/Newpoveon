"use client";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { NumberPad, ReactionPad, StroopBoard } from "@/components/brain/boards";
import { BigButton, ErrorBox, GameResult, GameShell, StartButton, useBrainGame, wait, type GameStart } from "@/components/brain/kit";
import { AGE_MAX, AGE_MIN, BA_MEMORY, BA_TAPS, BA_WORDS } from "@/lib/brain/brain-age";
import { words, type FocusAnswer, type Word } from "@/lib/brain/focus";
import { expected, nextStep, sequence, type Trial } from "@/lib/brain/memory";

type Phase = "intro" | "age" | "speed" | "memReady" | "memShow" | "memAnswer" | "focusReady" | "focus" | "checking" | "result" | "error";

/** Brain Age as a chat with Pove: your age (optional), then speed, memory and focus, then your brain age. */
export function BrainAgeGame(start: GameStart) {
  const g = useBrainGame("brain-age", start, (last) => [
    last ? `Welcome back! Last time your Brain Age score was ${last}. Let's see how you do today.` : "Hi, I'm Pove! Let's work out your brain age.",
    "3 short rounds: speed, memory and focus. About 5 minutes. Your brain age is free.",
  ]);
  const { say } = g;
  const [phase, setPhase] = useState<Phase>(start.initial ? "result" : "intro");
  const [seed, setSeed] = useState("");
  const [ageText, setAgeText] = useState("");
  const [step, setStep] = useState<{ length: number; attempt: number } | null>(null);
  const [showing, setShowing] = useState<number | null>(null);
  const [typed, setTyped] = useState<number[]>([]);
  const [list, setList] = useState<Word[]>([]);
  const age = useRef<number | null>(null);
  const speed = useRef<{ times: number[]; early: number } | null>(null);
  const memory = useRef<number[][]>([]);
  const trials = useRef<Trial[]>([]);

  const begin = async () => {
    memory.current = []; trials.current = []; speed.current = null; age.current = null;
    const s = await g.begin();
    if (!s) { setPhase("error"); return; }
    setSeed(s); setList(words(s, BA_WORDS));
    say("me", "Let's go!");
    say("pove", "First, how old are you? It's optional, and only used to compare with your brain age.");
    setPhase("age");
  };

  const setAge = (skip: boolean) => {
    const n = Number(ageText);
    if (!skip && (!Number.isInteger(n) || n < AGE_MIN || n > AGE_MAX)) return;
    age.current = skip ? null : n;
    say("me", skip ? "I'd rather not say" : `I'm ${n}`);
    say("pove", `Round 1 of 3: speed. When the box turns green, tap it as fast as you can. ${BA_TAPS} taps.`);
    setPhase("speed");
  };

  const speedDone = async (times: number[], early: number) => {
    speed.current = { times, early };
    const mid = [...times].sort((a, b) => a - b)[2];
    say("pove", `Nice: about ${mid} ms.`, "good");
    await wait(400);
    say("pove", "Round 2 of 3: memory. Numbers appear one at a time. Type them back in the same order.");
    setStep(nextStep("forward", []));
    setPhase("memReady");
  };

  const showSequence = async () => {
    if (!step) return;
    const seq = sequence(seed, "forward", step.length, step.attempt);
    setPhase("memShow"); setTyped([]);
    await wait(500);
    for (const v of seq) {
      setShowing(v); await wait(BA_MEMORY.showMs);
      setShowing(null); await wait(BA_MEMORY.gapMs);
    }
    setPhase("memAnswer");
  };

  const memSubmit = async (ans: number[]) => {
    if (!step) return;
    const want = expected("forward", sequence(seed, "forward", step.length, step.attempt));
    const correct = want.length === ans.length && want.every((v, i) => v === ans[i]);
    memory.current.push(ans);
    trials.current.push({ ...step, correct });
    say("me", ans.join(" "));
    const next = nextStep("forward", trials.current);
    setPhase("checking");
    await wait(300);
    if (correct) say("pove", next ? `Correct! Next: ${next.length} numbers.` : "Correct! That's the longest one.", "good");
    else say("pove", `Not quite. It was ${want.join(" ")}.${next ? ` One more try at ${next.length}.` : ""}`, "miss");
    if (next) { setStep(next); setPhase("memReady"); return; }
    await wait(400);
    say("pove", `Round 3 of 3: focus. Colour words appear in coloured ink. Tap the colour of the INK, not what the word says. ${BA_WORDS} words.`);
    setPhase("focusReady");
  };

  const focusDone = async (focus: FocusAnswer[]) => {
    say("pove", "All done! Working out your brain age…");
    setPhase("checking");
    const res = await g.finish({ age: age.current, reaction: speed.current, memory: memory.current, focus });
    if (!res) { setPhase("error"); return; }
    say("pove", `Your brain age is ${res.headline?.value ?? "ready"}${res.note ? ` (${res.note})` : ""}. Remember, it's a game estimate, not a medical test.`);
    setPhase("result");
  };

  const again = () => { g.clear(); say("pove", "Let's go again! Everything is new each time."); void begin(); };
  const ageOk = Number.isInteger(Number(ageText)) && Number(ageText) >= AGE_MIN && Number(ageText) <= AGE_MAX;

  return (
    <GameShell game="brain-age" history={g.history} icon="chart" title="Brain Age" sub="With Pove · about 5 minutes · free to play" msgs={g.msgs} thinking={g.marking} atResult={phase === "result"} playing={!["intro", "result", "error"].includes(phase)} follow={`${phase}-${step?.length}-${step?.attempt}`}
      foot="A brain game for fun and tracking your own progress, not a medical test. It can't tell you anything about brain health. Worried about your memory or thinking? Talk to a doctor.">
      {phase === "intro" && <StartButton onClick={begin} />}

      {phase === "age" && (
        <form onSubmit={(e) => { e.preventDefault(); setAge(false); }} className="grid gap-2 rounded-[28px] bg-surface p-4 shadow-[0_2px_4px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.35)]">
          <label className="text-[13px] font-semibold" htmlFor="ba-age">Your age</label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input id="ba-age" inputMode="numeric" pattern="[0-9]*" maxLength={2} value={ageText} onChange={(e) => setAgeText(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 34"
              className="min-h-[52px] w-full min-w-0 rounded-[var(--radius-md)] border border-line bg-surface px-4 text-[16.5px]" />
            <button type="submit" disabled={!ageOk} className="inline-flex min-h-[52px] items-center gap-1.5 rounded-full bg-[var(--ga)] shadow-[0_12px_24px_-14px_var(--gd)] px-5 text-[15px] font-bold text-white disabled:opacity-40">Next <Icon name="arrowRight" size={18} strokeWidth={2.4} /></button>
          </div>
          <button type="button" onClick={() => setAge(true)} className="justify-self-start text-[13px] font-semibold text-muted underline">Skip this</button>
        </form>
      )}

      {phase === "speed" && <ReactionPad key={seed} seed={seed} taps={BA_TAPS} onDone={speedDone} />}

      {phase === "memReady" && step && <BigButton onClick={showSequence}>{step.length === BA_MEMORY.start && step.attempt === 0 ? "I'm ready" : "Next"} · {step.length} numbers</BigButton>}
      {(phase === "memShow" || phase === "memAnswer") && step && (
        <NumberPad shown={showing} showing={phase === "memShow"} need={step.length} backward={false} typed={typed} setTyped={setTyped} onDone={memSubmit} />
      )}

      {phase === "focusReady" && <BigButton onClick={() => setPhase("focus")}>I&rsquo;m ready · {BA_WORDS} words</BigButton>}
      {phase === "focus" && <StroopBoard key={seed} list={list} onDone={focusDone} />}

      {phase === "error" && <ErrorBox error={g.error} onRetry={() => { g.clear(); void begin(); }} />}
      {phase === "result" && <GameResult game="brain-age" name="Brain Age" g={g} onPlayAgain={again} />}
    </GameShell>
  );
}
