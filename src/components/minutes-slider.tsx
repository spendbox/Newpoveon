"use client";
import { Icon } from "@/components/icons";
import { DEFAULT_CHAT_MINUTES, MAX_TOPUP, MIN_TOPUP } from "@/lib/pove-call/util";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const frac = (m: number) => (m - MIN_TOPUP) / (MAX_TOPUP - MIN_TOPUP);
/** Where a value sits on the bar, lined up with the centre of the 30px handle. */
const at = (m: number) => `calc(15px + (100% - 30px) * ${frac(m)})`;
export const QUICK_MINUTES = [5, 10, 15, 30];
const POPULAR = 10;
const MARKS = [5, 15, 30, 45, 60];

/**
 * The one minutes selector used everywhere Pove minutes are bought (home page, guest page, account):
 * minutes and price centred with − and + to fine-tune, what the minutes buy (calls or chats),
 * a smooth slider, and quick picks that show their price. Change it here and every page follows.
 */
export function MinutesSlider({ value, onChange, price, dark = false, name, chatMinutes = DEFAULT_CHAT_MINUTES }: { value: number; onChange: (m: number) => void; price: number; dark?: boolean; name?: string; /** Minutes one text chat uses: shows how many chats the minutes buy. */ chatMinutes?: number }) {
  const chats = chatMinutes > 0 ? Math.floor(value / chatMinutes) : 0;
  const set = (m: number) => onChange(Math.min(MAX_TOPUP, Math.max(MIN_TOPUP, m)));
  const muted = dark ? "text-white/60" : "text-muted";
  const accent = dark ? "text-[#6EE7B7]" : "text-brand";
  const step = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-30 ${dark ? "bg-white/10 text-white hover:bg-white/15" : "bg-surface-2 text-ink hover:bg-line"}`;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => set(value - 1)} disabled={value <= MIN_TOPUP} aria-label="One minute less" className={step}><Icon name="minus" size={18} strokeWidth={2.6} /></button>
        <div className="min-w-0 text-center">
          <p className="font-display text-[44px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{value}<span className={`ml-1.5 text-[15px] font-bold tracking-normal ${muted}`}>min</span></p>
          <p className={`mt-1 text-[19px] font-bold tabular-nums ${accent}`}>{naira(value * price)}</p>
        </div>
        <button type="button" onClick={() => set(value + 1)} disabled={value >= MAX_TOPUP} aria-label="One minute more" className={step}><Icon name="plus" size={18} strokeWidth={2.6} /></button>
      </div>

      <div className={`mx-auto mt-3 flex w-fit items-center rounded-full p-1 text-[12.5px] font-semibold tabular-nums ${dark ? "bg-white/8" : "bg-surface-2"}`} aria-live="polite">
        <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${dark ? "bg-white/10" : "bg-surface shadow-[0_1px_3px_rgb(22_27_34/0.12)]"}`}><Icon name="phone" size={13} strokeWidth={2.4} />{value} min of calls</span>
        {chats > 0 && <span className={`flex items-center gap-1.5 px-3 py-1.5 ${muted}`}>or<Icon name="chat" size={13} strokeWidth={2.4} />{chats} {chats === 1 ? "chat" : "chats"}</span>}
      </div>

      <div className="relative mt-4" style={dark ? ({ "--mins-thumb-ring": "#1F9A78" } as React.CSSProperties) : undefined}>
        <div aria-hidden className={`absolute inset-x-0 top-[17px] h-[10px] rounded-full ${dark ? "bg-white/12" : "bg-line"}`} />
        <div aria-hidden className="absolute top-[17px] left-0 h-[10px] rounded-full bg-[linear-gradient(90deg,#3FD39B,#1F9A78)]" style={{ width: at(value) }} />
        <input type="range" name={name} min={MIN_TOPUP} max={MAX_TOPUP} step={1} value={value} onChange={(e) => set(Number(e.target.value))}
          aria-label="Minutes" aria-valuetext={`${value} minutes, ${naira(value * price)}`} className="pv-mins" />
        <div aria-hidden className="relative h-4">
          {MARKS.map((m) => (
            <span key={m} className={`absolute top-0 -translate-x-1/2 text-[11px] font-semibold tabular-nums ${value >= m ? (dark ? "text-white/80" : "text-ink") : muted}`} style={{ left: at(m) }}>{m}</span>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {QUICK_MINUTES.map((m) => {
          const on = value === m;
          return (
            <button key={m} type="button" onClick={() => set(m)} aria-pressed={on}
              className={`relative flex min-h-[54px] flex-col items-center justify-center rounded-2xl px-1 text-center whitespace-nowrap transition active:scale-95 ${on ? (dark ? "bg-[#1F9A78] text-white" : "bg-ink text-white") : dark ? "bg-white/8 text-white ring-1 ring-white/10 hover:bg-white/12" : "bg-surface text-ink ring-1 ring-line hover:ring-line-strong"}`}>
              {m === POPULAR && <span className={`absolute -top-2 rounded-full px-1.5 py-px text-[9.5px] font-extrabold tracking-wide uppercase ${dark ? "bg-[#FFD166] text-ink" : "bg-[#FFD166] text-ink"}`}>Popular</span>}
              <b className="text-[14px] leading-tight">{m} min</b>
              <span className={`text-[11px] font-semibold tabular-nums ${on ? "text-white/85" : muted}`}>{naira(m * price)}</span>
            </button>
          );
        })}
      </div>
      <p className={`mt-3 text-center text-[11.5px] ${muted}`}>{naira(price)} a minute · most people need 5 to 10</p>
    </div>
  );
}
