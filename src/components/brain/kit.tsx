"use client";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import type { GameSlug } from "@/lib/brain/games";
import type { PlayResult } from "@/lib/brain/types";
import { ResultCard } from "./result-card";

/** The pieces every brain game shares: the chat with Pove, starting and finishing a play, the result. */
export type Msg = { id: number; from: "pove" | "me"; text: string; tone?: "good" | "miss" };
export interface GameStart { initial: PlayResult | null; price: number; bundle?: { price: number } | null; guest: boolean; history: { score: number; at: string }[] }
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useBrainGame(game: GameSlug, start: GameStart, greeting: (lastScore: number | null) => string[]) {
  const nid = useRef(0);
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (start.initial) return [];
    const last = start.history[start.history.length - 1];
    return greeting(last ? last.score : null).map((text, i) => ({ id: -10 + i, from: "pove" as const, text }));
  });
  const [result, setResult] = useState<PlayResult | null>(start.initial);
  const [history, setHistory] = useState(start.history);
  const [meta, setMeta] = useState({ guest: start.guest, saved: true, price: start.price, bundle: start.bundle ?? null });
  const [error, setError] = useState("");
  const [marking, setMarking] = useState(false);
  const play = useRef<{ token: string; seed: string } | null>(null);

  const say = useCallback((from: Msg["from"], text: string, tone?: Msg["tone"]) => setMsgs((m) => [...m.slice(-30), { id: nid.current++, from, text, tone }]), []);
  const clear = useCallback(() => setMsgs([]), []);

  /** Gets a fresh seed from the server. Returns it, or null (and sets the error) if that failed. */
  const begin = useCallback(async (): Promise<string | null> => {
    setError(""); setResult(null);
    try {
      const r = await fetch("/api/brain/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ game }) });
      const j = (await r.json()) as { token?: string; seed?: string; error?: string };
      if (!j.token || !j.seed) throw new Error(j.error ?? "Couldn't start. Please try again.");
      play.current = { token: j.token, seed: j.seed };
      return j.seed;
    } catch (e) { setError((e as Error).message); return null; }
  }, [game]);

  /** Sends the answers to be checked and scored. Returns the result, or null (and sets the error). */
  const finish = useCallback(async (answers: unknown): Promise<PlayResult | null> => {
    setMarking(true);
    try {
      const r = await fetch("/api/brain/finish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: play.current?.token, answers }) });
      const j = (await r.json()) as { result?: PlayResult; price?: number; bundle?: { price: number } | null; saved?: boolean; guest?: boolean; error?: string };
      if (!j.result) throw new Error(j.error ?? "Couldn't work out your score. Please try again.");
      const res = j.result;
      setResult(res);
      setMeta({ guest: j.guest ?? true, saved: j.saved ?? false, price: j.price ?? start.price, bundle: j.bundle ?? null });
      setHistory((h) => [...h, { score: res.score, at: res.createdAt }]);
      return res;
    } catch (e) { setError((e as Error).message); return null; }
    finally { setMarking(false); }
  }, [start.price]);

  const token = useCallback(() => play.current?.token ?? "", []);

  return { msgs, say, clear, begin, finish, token, marking, result, history, meta, error, setError };
}

/** The page around a game: title, the chat, the game itself, and the honest note at the bottom. */
/** Keys for playing on a computer. Ignored while typing in a box. */
export function useKeys(on: (e: KeyboardEvent) => void, active = true) {
  const fire = useEffectEvent(on);
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return; fire(e); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active]);
}

/**
 * The page around a game: title, the chat, the game itself, and the honest note at the bottom.
 * It keeps the latest message in view, opens a result at the top of its card, shows Pove "typing"
 * while the answers are marked, and asks before leaving in the middle of a game.
 */
export function GameShell({ icon, title, sub, msgs, children, foot, follow, thinking = false, atResult = false, playing = false }: {
  icon: IconName; title: string; sub: string; msgs: Msg[]; children: ReactNode; foot: string; follow?: unknown; thinking?: boolean; atResult?: boolean; playing?: boolean;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const result = atResult ? box.current?.querySelector<HTMLElement>("[data-result]") : null;
    if (result) result.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    else end.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [msgs, follow, reduce, atResult, thinking]);
  useEffect(() => {
    if (!playing) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [playing]);
  return (
    <div ref={box} className="mx-auto flex w-full max-w-[560px] flex-col gap-3 px-4 pt-4 pb-10">
      <header className="flex items-center gap-3 pb-1">
        <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-[#136f58]"><Icon name={icon} size={22} strokeWidth={2.2} /></span>
        <div><h1 className="text-[20px] leading-tight font-bold">{title}</h1><p className="text-[13px] text-muted">{sub}</p></div>
      </header>
      <ChatLog msgs={msgs} />
      {thinking && <Thinking />}
      {children}
      <p className="mt-4 text-center text-[12.5px] leading-snug text-subtle">{foot}</p>
      <div ref={end} />
    </div>
  );
}

/** Pove "typing": three dots while the answers are being marked. */
function Thinking() {
  return (
    <div className="flex items-end gap-2" role="status" aria-label="Pove is marking your answers">
      <span className="w-9 shrink-0" />
      <span className="flex gap-1.5 rounded-[18px] rounded-bl-[6px] bg-surface-2 px-4 py-3.5">
        {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-muted motion-reduce:animate-none" style={{ animationDelay: `${i * 140}ms` }} />)}
      </span>
    </div>
  );
}

export function ChatLog({ msgs }: { msgs: Msg[] }) {
  const reduce = useReducedMotion();
  return (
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
  );
}

export function BigButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="mt-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-ink text-[17px] font-bold text-white active:scale-[.99]">{children}</button>;
}

export const StartButton = ({ onClick }: { onClick: () => void }) => <BigButton onClick={onClick}>Start the test <Icon name="arrowRight" size={20} strokeWidth={2.4} /></BigButton>;

export function ErrorBox({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="rounded-[var(--radius-lg)] bg-act-bg p-4 text-[15px] text-act-text">
      <p className="font-semibold">{error}</p>
      <button type="button" onClick={onRetry} className="mt-3 inline-flex min-h-[46px] items-center rounded-full bg-ink px-5 font-bold text-white">Start again</button>
    </div>
  );
}

/** The result card, wired to the game's state. */
export function GameResult({ game, name, g, onPlayAgain }: { game: GameSlug; name: string; g: ReturnType<typeof useBrainGame>; onPlayAgain: () => void }) {
  if (!g.result) return null;
  return <div data-result className="scroll-mt-3"><ResultCard gameName={name} game={game} result={g.result} history={g.history} price={g.meta.price} bundle={g.meta.bundle} guest={g.meta.guest} saved={g.meta.saved} onPlayAgain={onPlayAgain} /></div>;
}
