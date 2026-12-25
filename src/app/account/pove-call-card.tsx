import Link from "next/link";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";

/** Talk to Pove on Home: Call or Chat open the Pove page with that pop-up already showing. */
export function PoveCallCard() {
  const btn = "flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-[14px] font-bold transition active:scale-[.98]";
  return (
    <section className="rounded-[24px] bg-surface p-4 ring-1 ring-line" aria-labelledby="pove-home">
      <Link href="/account/dr-pove" className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF]"><Pove size={34} doctor /></span>
        <span className="min-w-0 flex-1">
          <span id="pove-home" className="block text-[16px] leading-tight font-bold">Talk to Pove</span>
          <span className="block text-[12.5px] text-muted">Your AI health assistant</span>
        </span>
        <Icon name="arrowRight" size={17} strokeWidth={2.2} className="shrink-0 text-subtle" />
      </Link>
      <div className="mt-3 flex gap-2">
        <Link href="/account/dr-pove?start=call" className={`${btn} bg-[#FFD166] text-ink`}><Icon name="phone" size={16} strokeWidth={2.4} />Call</Link>
        <Link href="/account/dr-pove?start=chat" className={`${btn} bg-[#136F58] text-white`}><Icon name="chat" size={16} strokeWidth={2.4} />Chat</Link>
      </div>
    </section>
  );
}
