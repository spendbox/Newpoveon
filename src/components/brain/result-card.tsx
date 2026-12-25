"use client";
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PlayResult, ResultPart } from "@/lib/brain/types";
import { ProgressChart } from "./progress-chart";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Made-up rows shown blurred behind the unlock button, so people see what they'd get. */
const SAMPLE: Record<string, ResultPart[]> = {
  memory: [{ title: "Numbers forward", value: "7 numbers", percentile: 66, typical: "Most adults: 5 to 8" }, { title: "Numbers backward", value: "5 numbers", percentile: 58, typical: "Most adults: 4 to 6" }, { title: "Tiles", value: "6 tiles", percentile: 70, typical: "Most adults: 5 to 7" }],
  reaction: [{ title: "Average speed", value: "281 ms", percentile: 66, typical: "Most adults: 250 to 350 ms" }, { title: "Fastest tap", value: "240 ms", percentile: 64, typical: "Most adults' best: 215 to 295 ms" }, { title: "Steadiness", value: "varies by 22 ms", typical: "Smaller means steadier" }],
  iq: [{ title: "Easier puzzles (1 to 8)", value: "8 of 8", typical: "Most adults get nearly all of these" }, { title: "Medium puzzles (9 to 14)", value: "4 of 6", typical: "Most adults get about half or more" }, { title: "Hardest puzzles (15 to 20)", value: "2 of 6", typical: "Few people get most of these" }],
  "brain-age": [{ title: "Speed", value: "281 ms", percentile: 66, typical: "Most adults: 250 to 350 ms on a phone" }, { title: "Memory", value: "7 numbers", percentile: 62, typical: "Most adults: 5 to 8 numbers" }, { title: "Focus", value: "15 of 16 right · 850 ms a word", percentile: 58, typical: "Colour words: right answers and speed together" }],
  focus: [{ title: "Accuracy", value: "23 of 24 right", percentile: 50, typical: "Most adults: 22 to 24 right" }, { title: "Speed", value: "840 ms a word", percentile: 64, typical: "Most adults: 750 to 1,050 ms" }, { title: "Focus when they clash", value: "90 ms slower", percentile: 66, typical: "Most adults slow down by 50 to 200 ms" }],
};

/**
 * A finished play. The score is always free. The full result (percentile, the breakdown and the
 * progress chart) shows once unlocked; until then it's blurred behind one clear "See it for ₦…" button.
 */
export function ResultCard({ gameName, game, result, history, price, bundle = null, guest, saved, onPlayAgain }: {
  gameName: string; game: string; result: PlayResult; history: { score: number; at: string }[];
  price: number; bundle?: { price: number } | null; guest: boolean; saved: boolean; onPlayAgain: () => void;
}) {
  const full = result.full;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shared, setShared] = useState(false);

  const unlock = async (all = false) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/brain/unlock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ game, email, bundle: all }) });
      const j = (await r.json()) as { url?: string; error?: string };
      if (j.url) { window.location.href = j.url; return; }
      setErr(j.error ?? "Something went wrong. Please try again.");
    } catch { setErr("No connection. Please try again."); }
    setBusy(false);
  };
  const share = async () => {
    const url = `${window.location.origin}/b/${game}/${result.headline ? result.headline.value : result.score}`;
    const text = result.headline ? `My brain age is ${result.headline.value} on Poveon. What's yours?` : `I scored ${result.score} on Poveon's ${gameName}. Can you beat me?`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setShared(true); }
    } catch { /* closed the share sheet */ }
  };

  return (
    <div className="overflow-hidden rounded-[28px] bg-surface shadow-[0_2px_4px_rgb(0_0_0/.04),0_24px_50px_-28px_rgb(0_0_0/.45)]">
      <div className="relative overflow-hidden bg-[linear-gradient(135deg,var(--ga,#136f58),var(--gd,#0f4f3e))] px-5 pt-5 pb-6 text-white">
        <span aria-hidden className="absolute -top-14 -right-12 size-44 rounded-full bg-white/8" />
        <p className="relative text-[12px] font-bold tracking-[0.14em] text-white/75 uppercase">{result.headline ? result.headline.label : `${gameName} score`}</p>
        <div className="relative mt-1 flex items-end gap-3">
          <span className="text-[62.5px] leading-none font-bold tabular-nums">{result.headline ? result.headline.value : result.score}</span>
          {result.headline ? <span className="mb-2 text-[16.5px] font-semibold text-white/85">years</span> : <span className="mb-2 rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold">{result.band}</span>}
        </div>
        {result.note && <p className="relative mt-3 text-[15px] font-semibold">{result.note}</p>}
        {result.headline && <p className="relative mt-1 text-[13px] text-white/85">Score {result.score}: {result.band.toLowerCase()}</p>}
        <p className="relative mt-2 text-[12.5px] text-white/75">On the usual scale: 100 is average, and most people score between 85 and 115.</p>
      </div>

      <div className="relative">
        <div className={full ? "" : "pointer-events-none select-none blur-[6px]"} aria-hidden={!full}>
          <div className="grid gap-4 p-5">
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[var(--gs,#eaf4ef)] text-[20.5px] font-bold text-[var(--go,#136f58)] tabular-nums">{full ? `${full.percentile}%` : "72%"}</span>
              <p className="text-[14px] leading-snug"><b>Better than {full ? full.percentile : 72}% of adults</b><span className="mt-0.5 block text-[12.5px] text-muted">{full ? full.basisText : "Estimate from published research."}</span></p>
            </div>
            <ul className="grid gap-2">
              {(full ? full.parts : SAMPLE[game] ?? SAMPLE.memory).map((p) => (
                <li key={p.title} className="rounded-[var(--radius-md)] bg-surface-2 px-3.5 py-3">
                  <div className="flex items-baseline justify-between gap-2"><b className="text-[14px]">{p.title}</b><span className="text-[14px] font-semibold tabular-nums">{p.value}</span></div>
                  {p.percentile !== undefined && <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-[var(--ga,#136f58)]" style={{ width: `${p.percentile}%` }} /></div>}
                  <p className="mt-1.5 text-[12px] text-muted">{p.typical}{p.percentile !== undefined && ` · better than ${p.percentile}%`}</p>
                </li>
              ))}
            </ul>
            <div>
              <p className="mb-1 text-[12.5px] font-semibold text-muted">Your progress</p>
              <ProgressChart points={full ? history : [{ score: 96, at: "2026-01-01" }, { score: 104, at: "2026-01-08" }, { score: 111, at: "2026-01-15" }]} />
            </div>
          </div>
        </div>
        {!full && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/40 p-5">
            <div className="w-full max-w-sm rounded-[var(--radius-lg)] border border-line bg-surface p-5 text-center shadow-[var(--shadow-md)]">
              <span className="mx-auto grid size-11 place-items-center rounded-full bg-[var(--gs,#eaf4ef)] text-[var(--ga,#136f58)]"><Icon name="lock" size={22} strokeWidth={2.2} /></span>
              <p className="mt-2 text-[15.5px] font-bold">See your full result</p>
              <p className="mt-1 text-[13px] text-muted">Your percentile, how you did in each round, and your progress over time. Every future {gameName} result included.</p>
              {guest && <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email for your receipt" className="mt-3 min-h-[48px] w-full rounded-[var(--radius-md)] border border-line bg-surface px-3.5 text-[15px]" />}
              <button type="button" onClick={() => unlock()} disabled={busy || (guest && !email.includes("@"))} className="mt-3 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[var(--ga,#161B22)] px-5 text-[15px] font-bold text-white shadow-[0_12px_24px_-14px_var(--gd,#000)] disabled:opacity-50">
                {busy ? "Opening payment…" : `Unlock for ${naira(price)}`}
              </button>
              {bundle && (
                <button type="button" onClick={() => unlock(true)} disabled={busy || (guest && !email.includes("@"))} className="mt-2 inline-flex min-h-[52px] w-full flex-col items-center justify-center rounded-[18px] border-2 border-[var(--ga,#136f58)] px-4 py-2 text-center text-[var(--ga,#136f58)] disabled:opacity-50">
                  <span className="text-[14px] font-bold">Unlock all 5 games for {naira(bundle.price)}</span>
                  <span className="text-[12px] font-semibold opacity-80">Every game, every future result</span>
                </button>
              )}
              {err && <p role="alert" className="mt-2 text-[12.5px] font-semibold text-act-text">{err}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-2 border-t border-line p-5">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onPlayAgain} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[var(--ga,#161B22)] px-4 text-[14px] font-bold text-white shadow-[0_12px_24px_-14px_var(--gd,#000)]"><Icon name="refresh" size={18} strokeWidth={2.4} />Play again</button>
          <button type="button" onClick={share} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-line px-4 text-[14px] font-bold"><Icon name="share" size={18} strokeWidth={2.4} />{shared ? "Link copied" : "Challenge"}</button>
        </div>
        {guest && saved && <p className="text-center text-[13px] text-muted"><Link href={`/login?next=/${game}`} className="font-semibold text-ink underline">Create a free account</Link> to keep your scores on any phone.</p>}
        {!saved && <p className="text-center text-[12.5px] text-muted">This score wasn&rsquo;t saved. <Link href={`/login?next=/${game}`} className="font-semibold text-ink underline">Log in</Link> to keep your progress.</p>}
      </div>
    </div>
  );
}
