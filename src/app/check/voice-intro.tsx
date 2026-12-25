"use client";
import { useEffect } from "react";
import { Icon } from "@/components/icons";
import { useVoice } from "@/components/chat/voice";
import { WELCOME } from "@/lib/voice/lines";
import { Pove } from "./pove";

/**
 * The full-screen welcome before the health check: Pove says hello and asks whether to continue
 * with audio (the questions read aloud) or without. The choice is remembered and can be changed
 * from the speaker button in the chat. Phones only play sound after a tap, so the hello is tried
 * on its own first and a "Hear Pove" button is there if it stays quiet.
 */
export function VoiceIntro({ onClose }: { onClose: () => void }) {
  const voice = useVoice();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- try the hello once when the screen opens
  useEffect(() => { voice.say([{ key: "welcome", text: WELCOME }]); }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-[linear-gradient(180deg,#E3F2EC_0%,#F4F7F5_60%)] px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-[430px] justify-start">
        <button type="button" onClick={() => { voice.stop(); onClose(); }} aria-label="Back to start" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"><Icon name="close" size={22} strokeWidth={2} /></button>
      </div>
      <div className="flex w-full max-w-[430px] flex-1 flex-col items-center justify-center text-center">
        <div className="relative">
          <span className={`absolute inset-0 -m-6 rounded-full bg-[#25A886]/15 ${voice.playing ? "animate-ping" : ""}`} aria-hidden="true" />
          <Pove size={150} happy wave />
        </div>
        <h1 className="mt-8 text-[30.5px] leading-tight font-bold">Hi, I&apos;m Pove</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">I&apos;ll guide you through your health check. I can read every question out loud, like a quick phone call. You can switch it off any time.</p>
        <button type="button" onClick={() => (voice.playing ? voice.stop() : voice.say([{ key: "welcome", text: WELCOME }]))}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold shadow-sm">
          <Icon name="sound" size={16} strokeWidth={2.2} />{voice.playing ? "Stop" : "Hear Pove say hello"}
        </button>
      </div>
      <div className="flex w-full max-w-[430px] flex-col gap-2.5">
        <button type="button" onClick={() => voice.choose(true)} className="flex h-[56px] items-center justify-center gap-2 rounded-full bg-ink text-[15.5px] font-bold text-white active:scale-[0.99]">
          <Icon name="sound" size={18} strokeWidth={2.2} />Continue with audio
        </button>
        <button type="button" onClick={() => voice.choose(false)} className="flex h-[52px] items-center justify-center rounded-full border border-line-strong bg-white text-[15px] font-semibold active:scale-[0.99]">
          Continue without audio
        </button>
        <p className="mt-1 text-center text-[12px] text-subtle">Use headphones in public places. Some questions are personal.</p>
      </div>
    </div>
  );
}
