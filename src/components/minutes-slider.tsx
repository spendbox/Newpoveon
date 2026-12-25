"use client";
import { Icon } from "@/components/icons";
import { DEFAULT_CHAT_MINUTES, MAX_TOPUP, MIN_TOPUP } from "@/lib/pove-call/util";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const pct = (m: number) => ((m - MIN_TOPUP) / (MAX_TOPUP - MIN_TOPUP)) * 100;
export const QUICK_MINUTES = [5, 10, 15, 30];

/**
 * The one minutes selector used everywhere Pove minutes are bought (home page, guest page, account):
 * minutes and price centred, the slider with the usual 5 to 10 minutes marked, and quick picks.
 * Change it here and every page follows.
 */
export function MinutesSlider({ value, onChange, price, dark = false, name, chatMinutes = DEFAULT_CHAT_MINUTES }: { value: number; onChange: (m: number) => void; price: number; dark?: boolean; name?: string; /** Minutes one text chat uses: shows how many chats the minutes buy. */ chatMinutes?: number }) {
  const chats = chatMinutes > 0 ? Math.floor(value / chatMinutes) : 0;
  const fill = pct(value), usual = pct(10);
  const muted = dark ? "text-white/65" : "text-muted";
  return (
    <div>
      <div className="text-center">
        <p className="font-display text-[42.5px] leading-none font-extrabold tabular-nums">{value} <span className={`text-[16.5px] font-bold ${muted}`}>minutes</span></p>
        <p className={`mt-1.5 text-[18.5px] font-bold tabular-nums ${dark ? "text-[#6EE7B7]" : "text-brand"}`}>{naira(value * price)}</p>
        <p className={`mt-1.5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold tabular-nums ${muted}`} aria-live="polite">
          <Icon name="phone" size={13} strokeWidth={2.4} />{value} min of calls
          {chats > 0 && <><span aria-hidden className="mx-0.5 opacity-50">·</span>or<Icon name="chat" size={13} strokeWidth={2.4} className="ml-0.5" />{chats} {chats === 1 ? "chat" : "chats"}</>}
        </p>
      </div>
      <div className="relative mt-2" style={dark ? ({ "--mins-thumb": "#1F9A78" } as React.CSSProperties) : undefined}>
        <div aria-hidden className={`absolute inset-x-0 top-[17px] h-[10px] rounded-full ${dark ? "bg-white/15" : "bg-line"}`} />
        <div aria-hidden className={`absolute top-[17px] left-0 h-[10px] rounded-full ${dark ? "bg-white/25" : "bg-brand/25"}`} style={{ width: `${usual}%` }} />
        <div aria-hidden className={`absolute top-[17px] left-0 h-[10px] rounded-full transition-[width] duration-75 ${dark ? "bg-[#1F9A78]" : "bg-ink"}`} style={{ width: `${fill}%` }} />
        <input type="range" name={name} min={MIN_TOPUP} max={MAX_TOPUP} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))}
          aria-label="Minutes" aria-valuetext={`${value} minutes, ${naira(value * price)}`} className="pv-mins" />
      </div>
      <div className={`flex justify-between text-[12px] font-semibold ${muted}`}>
        <span>{MIN_TOPUP} min</span><span className={dark ? "text-[#6EE7B7]" : "text-brand"}>Usual: 5 to 10 min</span><span>{MAX_TOPUP} min</span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {QUICK_MINUTES.map((m) => (
          <button key={m} type="button" onClick={() => onChange(m)} aria-pressed={value === m}
            className={`flex min-h-[40px] items-center justify-center rounded-full px-1 text-center text-[13px] font-semibold whitespace-nowrap transition ${value === m ? (dark ? "bg-[#1F9A78] text-white" : "bg-ink text-white") : dark ? "bg-white/10 text-white hover:bg-white/15" : "bg-surface-2 text-ink hover:bg-line"}`}>{m} min</button>
        ))}
      </div>
    </div>
  );
}
