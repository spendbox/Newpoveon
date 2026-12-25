"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { COLOURS, GAP_MS, LIMIT_MS, type FocusAnswer, type Word } from "@/lib/brain/focus";
import { delay, MAX_MS, MIN_MS } from "@/lib/brain/reaction";
import { useKeys, wait } from "./kit";

/** The play areas the brain games share: the reaction box, the colour-word board and the number pad. */

type Box = { k: "ready" } | { k: "wait" } | { k: "go" } | { k: "early" } | { k: "slow" } | { k: "time"; ms: number };

/** Tap the moment the box turns green. Calls onDone with the times and the number of too-soon taps. */
export function ReactionPad({ seed, taps, onDone }: { seed: string; taps: number; onDone: (times: number[], early: number) => void }) {
  const [box, setBox] = useState<Box>({ k: "ready" });
  const [times, setTimes] = useState<number[]>([]);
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

  const arm = () => {
    setBox({ k: "wait" });
    timer.current = setTimeout(() => setBox({ k: "go" }), delay(seed, attempt.current++));
  };

  /** `now`: when the finger touched (or the key went down), on the same clock as performance.now(). */
  const hit = (now: number) => {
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
      if (t.length === taps) setTimeout(() => onDone(t, Math.min(30, early.current)), 700);
      return;
    }
    if (times.length < taps) arm(); // ready, early, slow or a shown time: tap to go (again)
  };

  // Space or Enter works like a tap on a computer.
  useKeys((e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hit(e.timeStamp); } });
  const tap = (e: React.PointerEvent) => { e.preventDefault(); hit(e.timeStamp); };

  const look = {
    ready: { bg: "bg-[linear-gradient(160deg,#26303d,#141a22)]", big: "Tap to start", small: `Tap ${taps} times, each time it turns green` },
    wait: { bg: "bg-[#c62f24]", big: "Wait for green…", small: "Don't tap yet" },
    go: { bg: "bg-[#16a35a]", big: "TAP!", small: "" },
    early: { bg: "bg-[#e0a100]", big: "Too soon!", small: "Wait for green. Tap to try that one again." },
    slow: { bg: "bg-[linear-gradient(160deg,#26303d,#141a22)]", big: "Missed it", small: "That one took too long. Tap to redo it." },
    time: { bg: "bg-[linear-gradient(160deg,#26303d,#141a22)]", big: box.k === "time" ? `${box.ms} ms` : "", small: times.length < taps ? `${taps - times.length} to go · tap to continue` : "All done!" },
  }[box.k];

  return (
    <div className="grid gap-3">
      <button type="button" onPointerDown={tap} onContextMenu={(e) => e.preventDefault()} aria-live="assertive"
        className={`grid h-[min(52vh,380px)] w-full touch-none select-none place-items-center rounded-[28px] text-white shadow-[0_22px_44px_-24px_rgb(0_0_0/.55)] transition-colors duration-150 [-webkit-tap-highlight-color:transparent] ${look.bg}`}>
        <span className="grid gap-2 px-6 text-center">
          <span className={`font-display font-bold tracking-[-0.02em] tabular-nums ${box.k === "go" ? "text-[82.5px]" : box.k === "time" ? "text-[58.5px]" : "text-[38.5px]"} leading-none`}>{look.big}</span>
          {look.small && <span className="text-[14px] text-white/85">{look.small}</span>}
        </span>
      </button>
      <p className="hidden text-center text-[12px] text-subtle md:block">On a computer, you can press Space instead of tapping.</p>
      <div className="flex justify-center gap-2" aria-label="Your taps">
        {Array.from({ length: taps }, (_, i) => (
          <span key={i} className={`min-w-[58px] rounded-full px-2 py-1.5 text-center text-[12.5px] font-semibold tabular-nums ${times[i] ? "bg-[var(--ga,#136f58)] text-white" : "bg-surface text-subtle ring-1 ring-line"}`}>{times[i] ? `${times[i]}` : i + 1}</span>
        ))}
      </div>
    </div>
  );
}

/** Colour words in coloured ink: tap the colour of the ink. Calls onDone with every answer and its time. */
export function StroopBoard({ list, onDone }: { list: Word[]; onDone: (answers: FocusAnswer[]) => void }) {
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<"right" | "wrong" | null>(null);
  const answers = useRef<FocusAnswer[]>([]);
  const t0 = useRef(0);
  const limit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locked = useRef(true);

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
    if (answers.current.length === list.length) { onDone(answers.current); return; }
    await wait(GAP_MS);
    setI((n) => n + 1);
    setVisible(true);
  };

  useEffect(() => {
    const go = setTimeout(() => setVisible(true), 900);
    return () => { clearTimeout(go); if (limit.current) clearTimeout(limit.current); };
  }, []);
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

  // On a computer: 1 to 4, or the first letter of the colour.
  useKeys((e) => {
    const n = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : COLOURS.findIndex((c) => c.name[0].toLowerCase() === e.key.toLowerCase());
    if (n >= 0 && !e.repeat) void answer(n, e.timeStamp);
  });

  const w = list[i];
  return (
    <div className="grid gap-3 rounded-[28px] bg-surface p-4 shadow-[0_2px_4px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.35)]">
      <div className="flex items-center justify-between text-[12.5px] font-semibold text-muted">
        <span>Word {Math.min(i + 1, list.length)} of {list.length}</span>
        <span className="h-2 w-32 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-[var(--ga,#136f58)] transition-[width] duration-300" style={{ width: `${(i / list.length) * 100}%` }} /></span>
      </div>
      <div className={`grid h-44 place-items-center rounded-[22px] border-[3px] bg-surface-2 transition-colors ${flash === "right" ? "border-[#1e9e5a]" : flash === "wrong" ? "border-[#b3261e]" : "border-transparent"}`}>
        {visible && w && <span className="font-display text-[54.5px] font-black tracking-wide select-none" style={{ color: COLOURS[w.ink].hex }}>{COLOURS[w.word].name.toUpperCase()}</span>}
        {!visible && <span className="text-[26.5px] text-subtle">+</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {COLOURS.map((c, n) => (
          <button key={c.name} type="button" onPointerDown={(e) => { e.preventDefault(); void answer(n, e.timeStamp); }}
            className={`grid min-h-[68px] touch-none place-items-center rounded-[20px] text-[17.5px] shadow-[inset_0_-4px_0_rgb(0_0_0/.18)] transition-transform font-bold select-none active:scale-95 [-webkit-tap-highlight-color:transparent] ${n === 3 ? "text-ink" : "text-white"}`} style={{ background: c.hex }}>
            {c.name}<span className="sr-only"> (key {n + 1})</span>
          </button>
        ))}
      </div>
      <p className="hidden text-center text-[12px] text-subtle md:block">On a computer: press R, B, G or Y.</p>
    </div>
  );
}

/** Numbers appear in a big box, then an on-screen keypad (no phone keyboard popping up). Sends when all are typed. */
export function NumberPad({ shown, showing, need, backward, typed, setTyped, onDone }: {
  shown: number | null; showing: boolean; need: number; backward: boolean; typed: number[]; setTyped: (t: number[]) => void; onDone: (a: number[]) => void;
}) {
  const press = (d: number) => {
    if (showing || typed.length >= need) return;
    const t = [...typed, d];
    setTyped(t);
    if (t.length === need) setTimeout(() => onDone(t), 180);
  };
  // Number keys and Backspace on a computer.
  useKeys((e) => {
    if (/^[0-9]$/.test(e.key)) press(Number(e.key));
    else if (e.key === "Backspace" && !showing) setTyped(typed.slice(0, -1));
  });
  return (
    <div className="grid gap-3 rounded-[28px] bg-surface p-4 shadow-[0_2px_4px_rgb(0_0_0/.04),0_18px_40px_-24px_rgb(0_0_0/.35)]">
      <div className="grid h-32 place-items-center rounded-[22px] bg-[linear-gradient(160deg,var(--ga,#136f58),var(--gd,#0f2b24))] text-white">
        {showing
          ? <span key={String(shown)} className="font-display text-[70.5px] leading-none font-bold tabular-nums">{shown ?? ""}</span>
          : <div className="text-center"><p className="text-[12.5px] text-white/70">{backward ? "Type them in reverse order" : "Type them in the same order"}</p>
              <p className="mt-1 font-mono text-[28.5px] tracking-[0.3em]">{Array.from({ length: need }, (_, i) => (i < typed.length ? typed[i] : "·")).join("")}</p></div>}
      </div>
      <div className={`grid grid-cols-3 gap-2 ${showing ? "opacity-40" : ""}`}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <Key key={d} onClick={() => press(d)} disabled={showing}>{d}</Key>)}
        <Key onClick={() => setTyped(typed.slice(0, -1))} disabled={showing || !typed.length} aria-label="Delete"><Icon name="arrowLeft" size={22} strokeWidth={2.4} /></Key>
        <Key onClick={() => press(0)} disabled={showing}>0</Key>
        <span />
      </div>
      <p className="hidden text-center text-[12px] text-subtle md:block">On a computer, you can type the numbers on your keyboard.</p>
    </div>
  );
}

export function Key({ children, ...rest }: React.ComponentProps<"button">) {
  return <button type="button" {...rest} className="grid min-h-[60px] place-items-center rounded-[18px] bg-surface-2 text-[22.5px] font-bold shadow-[inset_0_-3px_0_rgb(0_0_0/.07)] transition-transform active:scale-95 active:bg-[var(--gs,#eaf4ef)] disabled:active:scale-100">{children}</button>;
}

