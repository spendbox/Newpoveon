"use client";
import { useRef, useState } from "react";

/**
 * The landing page explainer. Shows a poster with one big play button; the video (and its data)
 * only loads once someone presses play, then it plays with sound and normal controls.
 * Captions are part of the video itself, so it still makes sense with the sound off.
 */
export function ExplainerVideo({ src, poster, minutes = "1 min" }: { src: string; poster: string; minutes?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    setStarted(true);
    const v = ref.current;
    if (v) { v.controls = true; void v.play().catch(() => {}); }
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[28px] bg-[#161B22] shadow-[0_30px_80px_rgba(14,42,36,0.25)]">
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full"
        poster={poster}
        preload="none"
        playsInline
        aria-label="Video: how Poveon works"
      >
        <source src={src} type="video/mp4" />
        Your browser can&apos;t play this video.
      </video>
      {!started && (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 flex items-end justify-start bg-[linear-gradient(to_top,rgb(22_27_34/0.45),transparent_45%)] p-3 md:p-6 transition hover:bg-[#161B22]/20"
          aria-label="Play the video: how Poveon works"
        >
          <span className="flex items-center gap-2.5 rounded-full bg-[#FFD166] py-1.5 pr-4 pl-1.5 text-[13px] font-bold whitespace-nowrap text-[#161B22] shadow-[0_14px_40px_rgba(0,0,0,0.3)] transition group-hover:scale-105 md:py-4 md:pr-8 md:pl-4 md:text-[16.5px]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#161B22] md:h-14 md:w-14" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="#FFD166"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
            </span>
            <span className="md:hidden">Watch · {minutes}</span>
            <span className="hidden md:inline">Watch how it works · {minutes}</span>
          </span>
        </button>
      )}
    </div>
  );
}
