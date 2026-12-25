"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { numbersFromAnswers } from "@/lib/numbers";

/**
 * The shareable part of the results: their body-in-numbers card, made from their answers.
 * It shows heartbeats, breaths, sleep and steps, and a first name. Never age, risk or results.
 */
function useNumbersCard(answers: Record<string, unknown>, name: string, shape: "story" | "feed") {
  const [busy, setBusy] = useState(false);
  const n = numbersFromAnswers(answers, name);
  const q = new URLSearchParams(n ? { d: n.dob, s: n.steps, z: String(n.sleep) } : {});
  if (n?.heightCm) q.set("h", String(n.heightCm));
  if (n?.name) q.set("n", n.name);
  const src = (extra = "") => `/numbers/image?${q}&f=${shape}${extra}`;
  async function share() {
    setBusy(true);
    try {
      const res = await fetch(src());
      const file = new File([await res.blob()], "poveon-my-numbers.png", { type: "image/png" });
      const text = `My body in numbers. What are yours? ${location.origin}/numbers`;
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else if (navigator.share) await navigator.share({ text, url: `${location.origin}/numbers` });
      else location.href = src("&download=1");
    } catch { /* closed the share sheet */ } finally { setBusy(false); }
  }
  return { ok: !!n, q, src, share, busy };
}

/** Small version for the end of the check: the card and a share button. */
export function NumbersMini({ answers, name = "" }: { answers: Record<string, unknown>; name?: string }) {
  const { ok, src, share, busy } = useNumbersCard(answers, name, "story");
  if (!ok) return null;
  return (
    <div className="flex flex-col items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- a generated PNG */}
      <img src={src()} alt="Your body in numbers card" width={1080} height={1920} className="w-[150px] rounded-[14px] bg-[#161B22] shadow-[0_18px_40px_rgba(0,0,0,0.35)] md:w-[180px]" />
      <div className="mt-4 flex w-full max-w-[300px] gap-2"><ShareButtons busy={busy} onShare={share} href={src("&download=1")} /></div>
    </div>
  );
}

export function NumbersShare({ answers, name = "" }: { answers: Record<string, unknown>; name?: string }) {
  const [shape, setShape] = useState<"story" | "feed">("story");
  const { ok, q, src, share, busy } = useNumbersCard(answers, name, shape);
  if (!ok) return null;

  return (
    <section id="share" aria-labelledby="share-title" className="scroll-mt-20 overflow-hidden rounded-[28px] bg-[#161B22] p-5 text-white sm:p-7">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div>
          <p className="text-[12.5px] font-bold tracking-[0.08em] text-[#8FD3BF] uppercase">Something to share</p>
          <h2 id="share-title" className="mt-2 font-display text-[26.5px] leading-[1.08] font-bold">Your body in numbers</h2>
          <p className="mt-2 text-[14px] text-white/75">How many times your heart has beaten, how far you&apos;ve walked and more. Post it to your Status or feed. It never shows your age or anything about your health.</p>
          <div className="mt-4 flex rounded-full bg-white/10 p-1 sm:w-fit" role="group" aria-label="Card size">
            {(["story", "feed"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={shape === f} onClick={() => setShape(f)}
                className={`flex-1 rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap ${shape === f ? "bg-white text-[#161B22]" : "text-white/75"}`}>{f === "story" ? "For Status" : "For feed"}</button>
            ))}
          </div>
          <div className="mt-4 hidden gap-2 sm:flex">
            <ShareButtons busy={busy} onShare={share} href={src("&download=1")} />
          </div>
          <Link href={`/numbers?${q}`} className="mt-4 hidden items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#FFD166] hover:underline sm:inline-flex">See all your numbers <Icon name="arrowRight" size={14} /></Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a generated PNG */}
        <img key={shape} src={src()} alt="Your body in numbers card" width={1080} height={shape === "story" ? 1920 : 1350}
          className={`mx-auto w-full rounded-[20px] bg-[#161B22] shadow-[0_20px_40px_rgba(0,0,0,0.3)] ${shape === "story" ? "max-w-[240px]" : "max-w-[300px]"}`} />
        <div className="flex flex-col gap-3 sm:hidden">
          <div className="flex gap-2"><ShareButtons busy={busy} onShare={share} href={src("&download=1")} /></div>
          <Link href={`/numbers?${q}`} className="inline-flex items-center justify-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#FFD166]">See all your numbers <Icon name="arrowRight" size={14} /></Link>
        </div>
      </div>
    </section>
  );
}

function ShareButtons({ busy, onShare, href }: { busy: boolean; onShare: () => void; href: string }) {
  return (
    <>
      <button type="button" onClick={onShare} disabled={busy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#FFD166] px-6 text-[14px] font-bold whitespace-nowrap text-[#161B22] disabled:opacity-60">
        <Icon name="share" size={18} strokeWidth={2.2} /> Share my card
      </button>
      <a href={href} download="poveon-my-numbers.png" aria-label="Save as an image" title="Save as an image"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/12 text-white"><Icon name="download" size={18} strokeWidth={2.2} /></a>
    </>
  );
}
