"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import type { Phase, CallControls } from "./use-call";

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const STATUS: Record<Phase, string> = { ready: "Ready", ringing: "Calling…", idle: "Your turn", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking", ending: "Ending call…" };

function Ctl({ icon, label, on, onClick, disabled }: { icon: IconName; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label} className={`flex h-[52px] w-[52px] items-center justify-center rounded-full transition active:scale-95 disabled:opacity-35 ${on ? "bg-ink text-white" : "bg-ground text-ink"}`}>
      <Icon name={icon} size={22} strokeWidth={2} />
    </button>
  );
}
function EndBtn({ onClick, disabled, small = false }: { onClick: () => void; disabled?: boolean; small?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-label="End call" className={`flex items-center justify-center rounded-full bg-[#E0382A] text-white transition active:scale-95 disabled:opacity-60 ${small ? "h-[52px] w-[64px]" : "h-[70px] w-[70px]"}`}><Icon name="phone" size={small ? 22 : 28} strokeWidth={2.2} className="rotate-[135deg]" /></button>;
}
function CallBtn({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label="Call Dr. Pove" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#2FA88A] text-white shadow-[0_10px_30px_-6px_rgba(47,168,138,0.8)] transition active:scale-95"><Icon name="phone" size={30} strokeWidth={2.2} /></button>;
}
function Avatar({ size, ring, talking, level, listening }: { size: number; ring: boolean; talking: boolean; level: number; listening: boolean }) {
  const calm = useReducedMotion();
  return (
    <div className="relative flex items-center justify-center" style={{ width: size * 1.22, height: size * 1.22 }}>
      {!calm && ring && [0, 1, 2].map((i) => <motion.span key={i} aria-hidden className={`absolute rounded-full border-2 border-brand/30`} style={{ width: size, height: size }} animate={{ scale: [1, 1.22], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.7, ease: "easeOut" }} />)}
      <span aria-hidden className="absolute rounded-full bg-[#8FD3BF]/35 transition-transform duration-100" style={{ width: size, height: size, transform: `scale(${1 + level * 0.18})`, opacity: listening ? 1 : 0 }} />
      <span className="relative flex items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.45)]" style={{ width: size, height: size }}><Pove size={size * 0.78} doctor talking={talking} /></span>
    </div>
  );
}

/** The clock: not counting during Dr. Pove's introduction, or while the patient was away. */
export const clockText = (c: CallControls) => (!c.clockOn ? "Intro · not counted" : c.paused ? "Paused" : fmt(c.left));

/** A call with Dr. Pove: a light, calm screen with a floating button bar. */
export function CallScreen({ c, onMinimize }: { c: CallControls; onMinimize: () => void }) {
  const connected = c.phase !== "ready" && c.phase !== "ringing";
  const busy = c.phase === "ringing" || c.phase === "ending";
  const status = c.phase === "idle" && c.muted ? "Muted" : c.phase === "idle" && c.needTap ? "Tap below so Dr. Pove can hear you" : c.phase === "idle" && c.paused ? "Paused" : STATUS[c.phase];
  const caption = c.phase === "ready" ? "" : c.error ?? c.last;

  const emergency = c.emergency && (
    <div role="alert" className="mx-4 mb-3 rounded-[var(--radius-lg)] bg-act-bg p-4 text-act-text">
      <b className="block text-[16px]">This may be an emergency.</b>
      <span className="text-[14px]">Call 112 or go to the nearest hospital now.</span>
      <a href="tel:112" className="mt-2 flex min-h-[46px] items-center justify-center rounded-full bg-act-text font-bold text-white">Call 112</a>
    </div>
  );
  const typeBox = c.typing && connected && (
    <form onSubmit={(e) => { e.preventDefault(); c.submitDraft(); }} className="mx-4 mb-3 flex gap-2">
      <input value={c.draft} onChange={(e) => c.setDraft(e.target.value)} maxLength={600} placeholder="Type to Dr. Pove" aria-label="Type your reply" className={`min-h-[48px] min-w-0 flex-1 rounded-full px-5 text-[15px] outline-none border border-line-strong bg-surface`} />
      <button disabled={!c.draft.trim() || c.phase === "thinking" || c.phase === "ending"} className="min-h-[48px] rounded-full bg-[#2FA88A] px-5 text-[15px] font-semibold text-white disabled:opacity-50">Send</button>
    </form>
  );
  const micIcon: IconName = c.muted || !c.hasMic ? "micOff" : "mic";
  const shell = (bg: string, children: ReactNode) => <div className={`fixed inset-0 z-[70] flex flex-col pt-[max(env(safe-area-inset-top),14px)] pb-[max(env(safe-area-inset-bottom),18px)] ${bg}`}>{children}</div>;
  const foot = <p className={`mt-3 px-6 text-center text-[11px] text-subtle`}>An AI doctor model, not a human doctor. Calls help improve Dr. Pove. Emergency? Call 112.</p>;

  return shell("bg-[linear-gradient(180deg,#eef3f9_0%,#e3f1eb_100%)] text-ink", <>
    <div className="flex items-center justify-between px-5">
      <span className="flex items-center gap-2">
        {connected && (
          <button type="button" onClick={onMinimize} aria-label="Minimise the call. It keeps going while you use the app." title="Minimise"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow-sm transition active:scale-95">
            <Icon name="arrowLeft" size={18} strokeWidth={2.4} className="-rotate-90" />
          </button>
        )}
        <span className="rounded-full bg-surface px-3 py-1.5 text-[13px] font-semibold text-muted tabular-nums shadow-sm">{connected ? clockText(c) : "Dr. Pove"}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-brand shadow-sm"><Icon name="shield" size={13} strokeWidth={2.4} />AI doctor model</span>
    </div>
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Avatar size={168} ring={c.phase === "ringing" || c.phase === "speaking"} talking={c.phase === "speaking"} level={c.level} listening={c.phase === "listening"} />
      <h1 className="mt-4 font-display text-[26px] font-bold">Dr. Pove</h1>
      <span className="mt-1 inline-flex items-center gap-2 text-[14px] font-semibold text-brand">{(c.phase === "listening" || c.phase === "speaking") && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}{c.phase === "ready" ? "Your AI doctor model" : status}</span>
      {caption && <p className="mt-4 line-clamp-5 max-w-[32ch] text-[15px] leading-snug text-muted">{caption}</p>}
    </div>
    {connected && c.blocked && (
      <button type="button" onClick={c.unblock} className="mx-4 mb-3 flex min-h-[64px] items-center justify-center gap-3 rounded-[var(--radius-lg)] bg-[#161B22] text-[18px] font-bold text-white shadow-lg">
        <Icon name="sound" size={24} strokeWidth={2.4} className="text-[#FFD166]" />Tap to hear Dr. Pove
      </button>
    )}
    {connected && !c.sound && !c.blocked && (
      <button type="button" onClick={c.toggleSound} className="mx-4 mb-3 flex min-h-[52px] items-center justify-center gap-2 rounded-[var(--radius-lg)] bg-sun-soft px-4 text-[15px] font-bold text-[#6b4700]">
        <Icon name="mute" size={20} strokeWidth={2.4} />Dr. Pove&apos;s voice is off. Tap to turn it on
      </button>
    )}
    {connected && c.voiceTrouble && c.sound && !c.blocked && (
      <p role="status" className="mx-4 mb-3 rounded-[var(--radius-lg)] bg-sun-soft px-4 py-3 text-center text-[14px] text-[#6b4700]">The line is weak, so Dr. Pove&apos;s last words are written above. Check your phone&apos;s volume. He&apos;ll keep talking as the line improves.</p>
    )}
    {connected && c.needTap && !c.blocked && (
      <button type="button" onClick={() => void c.continueCall()} className="mx-4 mb-3 flex min-h-[64px] items-center justify-center gap-3 rounded-[var(--radius-lg)] bg-[#161B22] text-[18px] font-bold text-white shadow-lg">
        <Icon name="mic" size={24} strokeWidth={2.4} className="text-[#6EE7B7]" />Tap to keep talking
      </button>
    )}
    {connected && c.notice && <p role="status" className="mx-4 mb-3 rounded-[var(--radius-lg)] bg-surface px-4 py-3 text-center text-[14px] font-medium text-ink shadow-sm">{c.notice}</p>}
    {emergency}{typeBox}
    {c.phase === "ready" ? <div className="flex flex-col items-center gap-2 pb-4"><CallBtn onClick={() => void c.placeCall()} /><span className="text-[14px] font-semibold">Call Dr. Pove</span><span className="mt-1 max-w-[30ch] text-center text-[13px] text-muted">Stay on this screen during the call. If you leave the browser, the call pauses until you come back.</span></div> : (
      <div className="mx-auto flex items-center gap-3 rounded-full bg-surface p-2.5 shadow-[0_12px_40px_-12px_rgba(22,27,34,0.35)]">
        <Ctl icon={micIcon} label="Mute" on={c.muted || !c.hasMic} disabled={busy} onClick={() => void c.toggleMute()} />
        <Ctl icon="edit" label="Type" on={c.typing} disabled={busy} onClick={() => c.setTyping(!c.typing)} />
        <Ctl icon={c.sound ? "sound" : "mute"} label="Sound" on={!c.sound} disabled={busy} onClick={c.toggleSound} />
        <EndBtn small onClick={() => void c.finish()} disabled={c.phase === "ending"} />
      </div>
    )}
    {foot}
  </>);
}
