"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { Pove } from "@/app/check/pove";
import { Icon, type IconName } from "@/components/icons";
import type { Turn } from "@/lib/pove-call/util";
import { useCall, type Phase } from "./use-call";

export type CallLook = "classic" | "captions" | "light";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const STATUS: Record<Phase, string> = { ready: "Ready", ringing: "Calling…", idle: "Your turn", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking", ending: "Ending call…" };

function Ctl({ icon, label, on, onClick, disabled, dark = true, small = false }: { icon: IconName; label?: string; on?: boolean; onClick: () => void; disabled?: boolean; dark?: boolean; small?: boolean }) {
  const base = dark ? (on ? "bg-white text-night" : "bg-white/12 text-white") : on ? "bg-ink text-white" : "bg-ground text-ink";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label} className={`flex items-center justify-center rounded-full transition active:scale-95 disabled:opacity-35 ${small ? "h-[52px] w-[52px]" : "h-[66px] w-[66px]"} ${base}`}>
        <Icon name={icon} size={small ? 22 : 26} strokeWidth={2} />
      </button>
      {label && !small && <span className={`text-[12px] font-medium ${dark ? "text-white/70" : "text-muted"}`}>{label}</span>}
    </div>
  );
}
function EndBtn({ onClick, disabled, small = false }: { onClick: () => void; disabled?: boolean; small?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-label="End call" className={`flex items-center justify-center rounded-full bg-[#E0382A] text-white transition active:scale-95 disabled:opacity-60 ${small ? "h-[52px] w-[64px]" : "h-[70px] w-[70px]"}`}><Icon name="phone" size={small ? 22 : 28} strokeWidth={2.2} className="rotate-[135deg]" /></button>;
}
function CallBtn({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label="Call Dr Pove" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#2FA88A] text-white shadow-[0_10px_30px_-6px_rgba(47,168,138,0.8)] transition active:scale-95"><Icon name="phone" size={30} strokeWidth={2.2} /></button>;
}
function Avatar({ size, ring, talking, level, listening, light = false }: { size: number; ring: boolean; talking: boolean; level: number; listening: boolean; light?: boolean }) {
  const calm = useReducedMotion();
  return (
    <div className="relative flex items-center justify-center" style={{ width: size * 1.22, height: size * 1.22 }}>
      {!calm && ring && [0, 1, 2].map((i) => <motion.span key={i} aria-hidden className={`absolute rounded-full border-2 ${light ? "border-brand/30" : "border-white/25"}`} style={{ width: size, height: size }} animate={{ scale: [1, 1.22], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.7, ease: "easeOut" }} />)}
      <span aria-hidden className="absolute rounded-full bg-[#8FD3BF]/35 transition-transform duration-100" style={{ width: size, height: size, transform: `scale(${1 + level * 0.18})`, opacity: listening ? 1 : 0 }} />
      <span className="relative flex items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.45)]" style={{ width: size, height: size }}><Pove size={size * 0.78} doctor talking={talking} /></span>
    </div>
  );
}

/** A call with Dr Pove. Three looks while we choose one. */
export function CallScreen({ id, initial, secondsLeft, voice, look = "captions" }: { id: string; initial: Turn[]; secondsLeft: number; voice: boolean; look?: CallLook }) {
  const c = useCall({ id, initial, secondsLeft, serverVoice: voice });
  const connected = c.phase !== "ready" && c.phase !== "ringing";
  const busy = c.phase === "ringing" || c.phase === "ending";
  const status = c.phase === "idle" && c.muted ? "Muted" : STATUS[c.phase];
  const caption = c.phase === "ready" ? "" : c.error ?? c.last;
  const light = look === "light";

  const emergency = c.emergency && (
    <div role="alert" className="mx-4 mb-3 rounded-[var(--radius-lg)] bg-act-bg p-4 text-act-text">
      <b className="block text-[16px]">This may be an emergency.</b>
      <span className="text-[14px]">Call 112 or go to the nearest hospital now.</span>
      <a href="tel:112" className="mt-2 flex min-h-[46px] items-center justify-center rounded-full bg-act-text font-bold text-white">Call 112</a>
    </div>
  );
  const typeBox = c.typing && connected && (
    <form onSubmit={(e) => { e.preventDefault(); c.submitDraft(); }} className="mx-4 mb-3 flex gap-2">
      <input value={c.draft} onChange={(e) => c.setDraft(e.target.value)} maxLength={600} placeholder="Type to Dr Pove" aria-label="Type your reply" className={`min-h-[48px] min-w-0 flex-1 rounded-full px-5 text-[15px] outline-none ${light ? "border border-line-strong bg-surface" : "bg-white text-ink"}`} />
      <button disabled={!c.draft.trim() || c.phase === "thinking" || c.phase === "ending"} className="min-h-[48px] rounded-full bg-[#2FA88A] px-5 text-[15px] font-semibold text-white disabled:opacity-50">Send</button>
    </form>
  );
  const micIcon: IconName = c.muted || !c.hasMic ? "micOff" : "mic";
  const shell = (bg: string, children: ReactNode) => <div className={`fixed inset-0 z-[70] flex flex-col pt-[max(env(safe-area-inset-top),14px)] pb-[max(env(safe-area-inset-bottom),18px)] ${bg}`}>{children}</div>;
  const foot = <p className={`mt-3 px-6 text-center text-[11px] ${light ? "text-subtle" : "text-white/40"}`}>Dr Pove is an AI doctor model, not a human doctor. Emergency? Call 112.</p>;

  /* ---------------- A: Classic phone call ---------------- */
  if (look === "classic") return shell("bg-[linear-gradient(180deg,#2a3550_0%,#121826_100%)] text-white", <>
    <div className="px-6 pt-8 text-center">
      <h1 className="text-[30px] font-light tracking-tight">Dr Pove</h1>
      <p className="mt-1 text-[15px] text-white/60 tabular-nums">{connected ? `${status} · ${fmt(c.left)}` : c.phase === "ringing" ? "Calling…" : "AI doctor model"}</p>
    </div>
    <div className="flex flex-1 flex-col items-center justify-center">
      <Avatar size={132} ring={c.phase === "ringing" || c.phase === "speaking"} talking={c.phase === "speaking"} level={c.level} listening={c.phase === "listening"} />
      {caption && <p className="mt-6 line-clamp-2 max-w-[30ch] text-center text-[14.5px] leading-snug text-white/70">{caption}</p>}
    </div>
    {emergency}{typeBox}
    {c.phase === "ready" ? <div className="flex flex-col items-center gap-2 pb-4"><CallBtn onClick={() => void c.placeCall()} /><span className="text-[14px] text-white/80">Call</span></div> : <>
      <div className="mx-auto grid w-full max-w-[300px] grid-cols-3 gap-y-5">
        <Ctl icon={micIcon} label={c.muted || !c.hasMic ? "Unmute" : "Mute"} on={c.muted || !c.hasMic} disabled={busy} onClick={() => void c.toggleMute()} />
        <Ctl icon="edit" label="Keyboard" on={c.typing} disabled={busy} onClick={() => c.setTyping(!c.typing)} />
        <Ctl icon={c.sound ? "sound" : "mute"} label="Speaker" on={!c.sound} disabled={busy} onClick={c.toggleSound} />
      </div>
      <div className="mt-6 flex justify-center"><EndBtn onClick={() => void c.finish()} disabled={c.phase === "ending"} /></div>
    </>}
    {foot}
  </>);

  /* ---------------- C: Light and calm ---------------- */
  if (light) return shell("bg-[linear-gradient(180deg,#eef3f9_0%,#e3f1eb_100%)] text-ink", <>
    <div className="flex items-center justify-between px-5">
      <span className="rounded-full bg-surface px-3 py-1.5 text-[13px] font-semibold text-muted tabular-nums shadow-sm">{connected ? fmt(c.left) : "Dr Pove"}</span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-brand shadow-sm"><Icon name="shield" size={13} strokeWidth={2.4} />AI doctor model</span>
    </div>
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Avatar size={168} light ring={c.phase === "ringing" || c.phase === "speaking"} talking={c.phase === "speaking"} level={c.level} listening={c.phase === "listening"} />
      <h1 className="mt-4 font-display text-[26px] font-bold">Dr Pove</h1>
      <span className="mt-1 inline-flex items-center gap-2 text-[14px] font-semibold text-brand">{(c.phase === "listening" || c.phase === "speaking") && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}{c.phase === "ready" ? "Your AI doctor model" : status}</span>
      {caption && <p className="mt-4 line-clamp-3 max-w-[32ch] text-[15px] leading-snug text-muted">{caption}</p>}
    </div>
    {emergency}{typeBox}
    {c.phase === "ready" ? <div className="flex flex-col items-center gap-2 pb-4"><CallBtn onClick={() => void c.placeCall()} /><span className="text-[14px] font-semibold">Call Dr Pove</span></div> : (
      <div className="mx-auto flex items-center gap-3 rounded-full bg-surface p-2.5 shadow-[0_12px_40px_-12px_rgba(22,27,34,0.35)]">
        <Ctl small dark={false} icon={micIcon} label="Mute" on={c.muted || !c.hasMic} disabled={busy} onClick={() => void c.toggleMute()} />
        <Ctl small dark={false} icon="edit" label="Type" on={c.typing} disabled={busy} onClick={() => c.setTyping(!c.typing)} />
        <Ctl small dark={false} icon={c.sound ? "sound" : "mute"} label="Sound" on={!c.sound} disabled={busy} onClick={c.toggleSound} />
        <EndBtn small onClick={() => void c.finish()} disabled={c.phase === "ending"} />
      </div>
    )}
    {foot}
  </>);

  /* ---------------- B: Captions (default) ---------------- */
  return shell("bg-[radial-gradient(120%_70%_at_50%_0%,#24396b_0%,#14203d_60%,#0c1a2e_100%)] text-white", <>
    <div className="flex items-center gap-3 px-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)]"><Pove size={30} doctor /></span>
      <span className="min-w-0 flex-1"><b className="block text-[16px] leading-tight">Dr Pove</b><span className="text-[12.5px] text-white/60">AI doctor model · not a human doctor</span></span>
      {connected && <span className="rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold tabular-nums">{fmt(c.left)}</span>}
    </div>
    <div className="flex flex-1 flex-col items-center justify-center">
      <Avatar size={176} ring={c.phase === "ringing" || c.phase === "speaking"} talking={c.phase === "speaking"} level={c.level} listening={c.phase === "listening"} />
      <p className="mt-4 text-[15px] font-medium text-white/75">{c.phase === "ready" ? "Tap the green button to call" : status}</p>
    </div>
    {emergency}
    {caption && (
      <div className="mx-4 mb-3 rounded-[20px] bg-white/10 px-4 py-3 backdrop-blur">
        <p className="text-[11.5px] font-semibold tracking-wide text-[#8FD3BF] uppercase">{c.error ? "Note" : "Dr Pove"}</p>
        <p className="mt-0.5 line-clamp-3 text-[14.5px] leading-snug text-white/90">{caption}</p>
      </div>
    )}
    {typeBox}
    {c.phase === "ready" ? <div className="flex justify-center pb-4"><CallBtn onClick={() => void c.placeCall()} /></div> : (
      <div className="mx-auto flex items-center gap-4 rounded-full bg-white/8 px-4 py-3">
        <Ctl small icon={micIcon} label="Mute" on={c.muted || !c.hasMic} disabled={busy} onClick={() => void c.toggleMute()} />
        <Ctl small icon="edit" label="Type" on={c.typing} disabled={busy} onClick={() => c.setTyping(!c.typing)} />
        <Ctl small icon={c.sound ? "sound" : "mute"} label="Sound" on={!c.sound} disabled={busy} onClick={c.toggleSound} />
        <EndBtn small onClick={() => void c.finish()} disabled={c.phase === "ending"} />
      </div>
    )}
    {foot}
  </>);
}
