"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { ToolVideo } from "@/components/tools/tool-video";
import type { Tool } from "@/lib/tools/registry";
import { AGREE_LABEL, AGREEMENT, NOT_SHARED, SHARED } from "@/lib/families/agreement";
import { joinAction } from "./actions";

const VIDEO: Tool = {
  slug: "family-sync", name: "Family Sync", tagline: "How joining a family works.", need: "family", icon: "family", tint: "#E3F2EC", ink: "#136F58", time: "1 min", access: "free",
  why: "", source: "You choose what to share. You can hide it or leave at any time.",
};

/** Three steps before joining: watch the video, read what is shared, then agree and join. */
export function JoinFlow({ token, family, by, label }: { token: string; family: string; by: string; label: string | null }) {
  const router = useRouter();
  const [watched, setWatched] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const step = !watched ? 1 : !agreed ? 2 : 3;

  const join = () => start(async () => {
    setError(null);
    const r = await joinAction(token, watched, agreed);
    if (r.familyId) router.push(`/account/families/${r.familyId}`); else setError(r.error ?? "Couldn't join. Please try again.");
  });

  const dot = (n: number, text: string) => (
    <li className={`flex items-center gap-2 text-[12.5px] font-semibold ${step >= n ? "text-ink" : "text-subtle"}`}>
      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${step > n ? "bg-primary text-white" : step === n ? "bg-ink text-white" : "bg-surface-2"}`}>{step > n ? <Icon name="check" size={12} strokeWidth={3} /> : n}</span>{text}
    </li>
  );

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Steps">{dot(1, "Watch")}{dot(2, "Read and agree")}{dot(3, "Join")}</ol>

      <section className="rounded-[var(--radius-xl)] border border-line bg-surface p-5" aria-labelledby="s1">
        <h2 id="s1" className="text-xl font-semibold">1. Watch how it works</h2>
        <p className="mt-1 text-[14px] text-muted">A short video on how family syncing works. Watch it to the end to continue.</p>
        <ToolVideo tool={VIDEO} onEnded={() => setWatched(true)} label={watched ? "Watch again" : "Watch the video"} />
        {watched && <p className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-good-text"><Icon name="check" size={16} strokeWidth={2.6} /> Watched</p>}
      </section>

      <section className={`rounded-[var(--radius-xl)] border border-line bg-surface p-5 ${watched ? "" : "opacity-50"}`} aria-labelledby="s2">
        <h2 id="s2" className="text-xl font-semibold">2. Read what is shared</h2>
        {!watched ? <p className="mt-1 text-[14px] text-muted">Watch the video first.</p> : (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-lg)] bg-good-bg p-4 text-good-text">
                <p className="text-[12.5px] font-bold tracking-[0.06em] uppercase">Shared with {family}</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13.5px]">{SHARED.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div className="rounded-[var(--radius-lg)] bg-surface-2 p-4">
                <p className="text-[12.5px] font-bold tracking-[0.06em] text-muted uppercase">Never shared</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13.5px]">{NOT_SHARED.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {AGREEMENT.map((a, i) => (
                <details key={a.title} open={i === 3} className="rounded-[var(--radius-lg)] border border-line p-4">
                  <summary className="cursor-pointer text-[15px] font-semibold">{a.title}</summary>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-snug text-ink/85">{a.points.map((p) => <li key={p}>{p}</li>)}</ul>
                </details>
              ))}
            </div>
            <label className="mt-4 flex items-start gap-3 rounded-[var(--radius-lg)] bg-sun-soft p-4 text-[14px] font-semibold">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />{AGREE_LABEL(family)}
            </label>
          </>
        )}
      </section>

      <section className={`rounded-[var(--radius-xl)] border border-line bg-surface p-5 ${step === 3 ? "" : "opacity-50"}`} aria-labelledby="s3">
        <h2 id="s3" className="text-xl font-semibold">3. Join {family}</h2>
        <p className="mt-1 text-[14px] text-muted">Invited by {by}{label ? `, as “${label}”` : ""}. You can hide your summary or leave from the family page at any time.</p>
        {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-act-text">{error}</p>}
        <button type="button" disabled={step !== 3 || pending} onClick={join} className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15.5px] font-bold text-white disabled:opacity-40">
          {pending ? "Joining…" : <>Join {family} <Icon name="arrowRight" size={18} strokeWidth={2.4} /></>}
        </button>
      </section>
    </div>
  );
}
