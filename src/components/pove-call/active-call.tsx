"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useRouter } from "@/lib/router";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";
import { CallScreen, STATUS, clockText } from "@/app/account/dr-pove/[id]/call-screen";
import { useCall } from "@/app/account/dr-pove/[id]/use-call";
import type { CallSession } from "./provider";

/** The live call: full screen, or minimised to a bar while the patient uses the rest of the app. */
export function ActiveCall({ session, minimized, setMinimized, close }: { session: CallSession; minimized: boolean; setMinimized: (m: boolean) => void; close: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const base = session.base ?? "/account/dr-pove";
  const page = `${base}/${session.id}`;
  const c = useCall({
    id: session.id, initial: session.initial, secondsLeft: session.secondsLeft, serverVoice: session.voice,
    // Hung up: show the summary.
    onEnded: () => { close(); if (path !== page) router.push(page); router.refresh(); },
  });

  function minimize() {
    setMinimized(true);
    if (path === page) router.push(base === "/talk" ? "/talk" : "/account");
  }

  // The round Dr. Pove button in the bottom bar opens the call that's already going, not a new one.
  useEffect(() => { if (minimized && path === base) setMinimized(false); }, [path, base, minimized, setMinimized]);

  // Minimised, the page moves down by the bar's height so the bar never covers the menu button.
  useEffect(() => {
    if (!minimized) return;
    const root = document.documentElement;
    root.style.setProperty("--call-bar", "calc(max(env(safe-area-inset-top), 10px) + 60px)");
    document.body.style.paddingTop = "var(--call-bar)";
    return () => { root.style.removeProperty("--call-bar"); document.body.style.paddingTop = ""; };
  }, [minimized]);

  if (!minimized) return <CallScreen c={c} onMinimize={minimize} />;

  const talking = c.phase === "speaking";
  const status = c.phase === "idle" && c.muted ? "Muted" : STATUS[c.phase];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[65] flex justify-center bg-ground/90 px-3 pt-[max(env(safe-area-inset-top),10px)] pb-1.5 backdrop-blur md:bg-transparent md:backdrop-blur-none">
      <div role="region" aria-label="Call with Dr. Pove" className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-full bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_70%,#136f58_140%)] p-1.5 pr-2 text-white shadow-[0_14px_40px_-10px_rgba(22,27,34,0.55)]">
        <button type="button" onClick={() => { if (c.blocked) c.unblock(); if (c.needTap) void c.continueCall(); setMinimized(false); }} aria-label="Open the call" className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)]">
            {(talking || c.phase === "listening") && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#6EE7B7]/40 motion-reduce:hidden" />}
            <Pove size={34} doctor talking={talking} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[14px] leading-tight">Dr. Pove <span className="font-semibold text-white/70 tabular-nums">· {clockText(c)}</span></b>
            <span className="block truncate text-[12.5px] font-semibold text-[#6EE7B7]">{c.blocked ? "Tap to hear Dr. Pove" : c.needTap ? "Tap to keep talking" : !c.sound ? "Voice off" : c.error ?? status} · Tap to open</span>
          </span>
        </button>
        <button type="button" onClick={() => void c.toggleMute()} aria-pressed={c.muted || !c.hasMic} aria-label="Mute" disabled={c.phase === "ending"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${c.muted || !c.hasMic ? "bg-white text-ink" : "bg-white/15 text-white"}`}>
          <Icon name={c.muted || !c.hasMic ? "micOff" : "mic"} size={18} strokeWidth={2} />
        </button>
        <button type="button" onClick={() => void c.finish()} aria-label="End call" disabled={c.phase === "ending"}
          className="flex h-10 w-12 shrink-0 items-center justify-center rounded-full bg-[#E0382A] text-white disabled:opacity-60">
          <Icon name="phone" size={18} strokeWidth={2.2} className="rotate-[135deg]" />
        </button>
      </div>
    </div>
  );
}
