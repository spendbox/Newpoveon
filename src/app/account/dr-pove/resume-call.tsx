import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import { RESUME_DAYS } from "@/lib/pove-call/util";
import { resumeCallAction } from "./actions";

export const minutesText = (secs: number) => { const m = Math.max(1, Math.floor(secs / 60)); return `${m} minute${m === 1 ? "" : "s"}`; };

/** "Carry on your call": a call that stopped early keeps its time, and carries on free. */
export function ResumeCall({ id, left, headline, notStarted = false, credit = false, className = "" }: { id: string; left: number; headline?: string | null; notStarted?: boolean; credit?: boolean; className?: string }) {
  return (
    <section aria-labelledby="resume" className={`rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#136f58_0%,#1d5c4d_100%)] p-5 text-white ${className}`}>
      <p className="text-[12px] font-bold tracking-[0.08em] text-[#FFD166] uppercase">{credit ? "Uses your call time" : notStarted ? "Already paid for" : "Free · no new charge"}</p>
      <h2 id="resume" className="mt-1 font-display text-[22px] leading-tight font-bold">{notStarted ? (credit ? "Your call is ready" : "Start the call you paid for") : "Carry on your call"}</h2>
      <p className="mt-1 text-[15px] leading-snug text-white/85">
        {notStarted ? `You have ${minutesText(left)}${credit ? " of call time" : ""}.` : credit
          ? <>Pick up your call{headline ? <> about &ldquo;{headline}&rdquo;</> : ""} right where you stopped, within {RESUME_DAYS} days. You have <b className="text-white">{minutesText(left)}</b> of call time.</>
          : <>You have <b className="text-white">{minutesText(left)}</b> left{headline ? <> on your call about &ldquo;{headline}&rdquo;</> : " on your last call"}. Dr Pove picks up right where you stopped. You can do this within {RESUME_DAYS} days of the call.</>}
      </p>
      <form action={resumeCallAction} className="mt-4">
        <input type="hidden" name="id" value={id} />
        <SubmitButton className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FFD166] px-6 text-[16.5px] font-bold text-[#161B22] sm:w-auto">
          <Icon name="phone" size={19} strokeWidth={2.4} />{notStarted ? "Start the call" : credit ? "Continue the call" : `Continue · ${minutesText(left)} left`}
        </SubmitButton>
      </form>
    </section>
  );
}
