import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { blockLabel, TOPUP_BLOCKS, timeText } from "@/lib/pove-call/util";
import { topupAction } from "./actions";

/** Call time, like airtime: see what's left, and top up in blocks of 15 minutes. */
export function CallTime({ seconds, price, added, need, className = "" }: { seconds: number; price: number; added?: number | null; need?: boolean; className?: string }) {
  const none = seconds < 60;
  return (
    <section id="time" aria-labelledby="time-h" className={`scroll-mt-6 rounded-[var(--radius-xl)] border border-line bg-surface p-5 ${className}`}>
      {added ? <p role="status" className="mb-3 flex items-center gap-2 rounded-[var(--radius-md)] bg-good-bg px-4 py-3 font-semibold text-good-text"><Icon name="check" size={18} strokeWidth={2.6} />Added {timeText(added)} to your call time.</p> : null}
      {need && none ? <p role="alert" className="mb-3 rounded-[var(--radius-md)] bg-sun-soft px-4 py-3 font-semibold text-[#6b4700]">Add call time to start a call.</p> : null}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Your call time</p>
          <h2 id="time-h" className="mt-0.5 font-display text-[30px] leading-none font-bold">{none ? "None yet" : timeText(seconds)}</h2>
        </div>
        <Icon name="phone" size={26} strokeWidth={2} className="mb-1 shrink-0 text-muted" />
      </div>
      <p className="mt-2 text-[14.5px] leading-snug text-muted">Top up like airtime. Calls use your time minute by minute, and whatever you don&apos;t use stays for your next call.</p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {TOPUP_BLOCKS.map((b) => (
          <form key={b} action={topupAction}>
            <input type="hidden" name="blocks" value={b} />
            <SubmitButton className={`flex min-h-[72px] w-full flex-col items-center justify-center rounded-[var(--radius-lg)] px-2 text-center ${b === 1 ? "bg-ink text-white" : "border border-line-strong hover:bg-surface-2"}`}>
              <span className="block text-[15.5px] leading-tight font-bold">{blockLabel(b)}</span>
              <span className={`mt-0.5 block text-[13.5px] font-semibold ${b === 1 ? "text-white/75" : "text-muted"}`}>₦{(price * b).toLocaleString("en-NG")}</span>
            </SubmitButton>
          </form>
        ))}
      </div>
    </section>
  );
}
