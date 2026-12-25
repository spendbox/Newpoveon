"use client";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import { gameBySlug, type GameSlug } from "@/lib/brain/games";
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
export function GameShell({ game, icon, title, sub, msgs, children, foot, follow, history = [], thinking = false, atResult = false, playing = false }: {
  game: GameSlug; icon: IconName; title: string; sub: string; msgs: Msg[]; children: ReactNode; foot: string; follow?: unknown;
  history?: { score: number; at: string }[]; thinking?: boolean; atResult?: boolean; playing?: boolean;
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
  const t = gameBySlug(game).theme;
  const vars = { "--ga": t.accent, "--gd": t.deep, "--gs": t.soft, "--go": t.on } as CSSProperties;
  const chips = sub.split(" · ").map((c) => c.charAt(0).toUpperCase() + c.slice(1));
  const best = history.length ? Math.max(...history.map((h) => h.score)) : null;
  const last = history.length ? history[history.length - 1].score : null;
  return (
    <div style={vars} className="min-h-[80svh] w-full bg-[linear-gradient(180deg,var(--gs)_0%,var(--gs)_55%,transparent_100%)]">
      <div ref={box} className="mx-auto flex w-full max-w-[600px] flex-col gap-3 px-4 pt-3 pb-10">
        <Link href="/brain" className="inline-flex min-h-[40px] w-fit items-center gap-1.5 rounded-full pr-3 text-[13px] font-semibold text-[var(--go)]">
          <Icon name="arrowLeft" size={17} strokeWidth={2.4} />All brain games
        </Link>
        <header className={`relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,var(--ga)_0%,var(--gd)_100%)] text-white shadow-[0_18px_40px_-22px_var(--gd)] transition-[padding] duration-300 ${playing ? "px-4 py-3" : "p-5"}`}>
          <span aria-hidden className="absolute -top-14 -right-10 size-44 rounded-full bg-white/10" />
          <span aria-hidden className="absolute -right-4 -bottom-16 size-28 rounded-full bg-white/[.07]" />
          <div className="relative flex items-center gap-3.5">
            <span className={`grid shrink-0 place-items-center bg-white/18 ring-1 ring-white/25 ${playing ? "size-10 rounded-[13px]" : "size-14 rounded-[18px]"}`}><Icon name={icon} size={playing ? 21 : 28} strokeWidth={2.2} /></span>
            <div className="min-w-0">
              <h1 className={`font-display leading-tight font-bold tracking-[-0.02em] ${playing ? "text-[17.5px]" : "text-[23.5px]"}`}>{title}</h1>
              {!playing && <p className="mt-1.5 flex flex-wrap gap-1.5">{chips.map((c) => <span key={c} className="rounded-full bg-white/15 px-2.5 py-0.5 text-[12px] font-semibold">{c}</span>)}</p>}
            </div>
          </div>
          {!playing && best !== null && game !== "brain-age" && (
            <div className="relative mt-4 grid grid-cols-3 gap-2">
              {([["Last score", last], ["Best score", best], ["Played", `${history.length}×`]] as const).map(([k, v]) => (
                <div key={k} className="rounded-[16px] bg-white/12 px-3 py-2"><p className="text-[11.5px] font-semibold text-white/75">{k}</p><p className="text-[18.5px] leading-tight font-bold tabular-nums">{v}</p></div>
              ))}
            </div>
          )}
          {!playing && game === "brain-age" && history.length > 0 && <p className="relative mt-3 text-[13px] font-semibold text-white/85">You&rsquo;ve played {history.length === 1 ? "once" : `${history.length} times`}. Play again to see how your brain age changes.</p>}
        </header>
        <div className="mt-1 flex flex-col gap-3">
          <ChatLog msgs={msgs} />
          {thinking && <Thinking />}
          {children}
        </div>
        <p className="mx-auto mt-5 flex max-w-[30em] items-start gap-2 text-[12px] leading-snug text-subtle"><Icon name="shield" size={15} strokeWidth={2} className="mt-px shrink-0" />{foot}</p>
        <div ref={end} />
      </div>
    </div>
  );
}

/** Pove "typing": three dots while the answers are being marked. */
function Thinking() {
  return (
    <div className="flex items-end gap-2" role="status" aria-label="Pove is marking your answers">
      <span className="w-9 shrink-0" />
      <span className="flex gap-1.5 rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgb(0_0_0/.05),0_6px_16px_-10px_rgb(0_0_0/.25)]">
        {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-[var(--ga,#5b6472)] motion-reduce:animate-none" style={{ animationDelay: `${i * 140}ms` }} />)}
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
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.25 }} className="flex items-end gap-2">
              <span className="w-9 shrink-0">{firstOfGroup && <Pove size={36} happy={m.tone === "good"} />}</span>
              <p className={`max-w-[85%] rounded-[20px] rounded-bl-[6px] px-4 py-2.5 text-[14.5px] leading-snug shadow-[0_1px_2px_rgb(0_0_0/.05),0_6px_16px_-10px_rgb(0_0_0/.25)] ${m.tone === "good" ? "bg-[#E3F6EC] text-[#0D4D38]" : m.tone === "miss" ? "bg-[#FFF1DF] text-[#7A4300]" : "bg-surface"}`}>
                {m.tone === "good" && <Icon name="check" size={15} strokeWidth={3} className="mr-1.5 -mt-0.5 inline" />}{m.text}
              </p>
            </motion.div>
          ) : (
            <motion.p key={m.id} initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.25 }} className="ml-auto max-w-[80%] rounded-[20px] rounded-br-[6px] bg-[var(--ga,#161B22)] px-4 py-2.5 text-[14.5px] font-semibold tracking-wide text-white shadow-[0_8px_18px_-12px_var(--gd,#000)]">{m.text}</motion.p>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function BigButton({ children, onClick, disabled = false }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="mt-2 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-full bg-[var(--ga,#161B22)] px-5 text-[15.5px] font-bold text-white shadow-[0_14px_28px_-14px_var(--gd,#000)] transition-[transform,background-color] hover:bg-[var(--gd,#000)] active:scale-[.98] disabled:opacity-50">
      {children}
    </button>
  );
}

export const StartButton = ({ onClick }: { onClick: () => void }) => <BigButton onClick={onClick}><Icon name="play" size={19} strokeWidth={2.4} />Start the test</BigButton>;

export function ErrorBox({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-[22px] bg-surface p-4 text-[14px] shadow-[0_6px_20px_-12px_rgb(0_0_0/.3)] ring-1 ring-act-bg">
      <p className="flex items-start gap-2 font-semibold text-act-text"><Icon name="warning" size={18} strokeWidth={2.3} className="mt-0.5 shrink-0" />{error}</p>
      <button type="button" onClick={onRetry} className="mt-3 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--ga,#161B22)] px-5 font-bold text-white"><Icon name="refresh" size={16} strokeWidth={2.4} />Start again</button>
    </div>
  );
}

/** The result card, wired to the game's state. */
export function GameResult({ game, name, g, onPlayAgain }: { game: GameSlug; name: string; g: ReturnType<typeof useBrainGame>; onPlayAgain: () => void }) {
  if (!g.result) return null;
  return <div data-result className="scroll-mt-3"><ResultCard gameName={name} game={game} result={g.result} history={g.history} price={g.meta.price} bundle={g.meta.bundle} guest={g.meta.guest} saved={g.meta.saved} onPlayAgain={onPlayAgain} /></div>;
}
