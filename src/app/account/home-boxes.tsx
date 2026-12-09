import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { LinkIcon } from "@/components/buttons";
import { KIND_LOOK } from "@/components/daily-card";
import { STATUS_STYLE } from "@/components/ui";
import type { Kind } from "@/lib/cards/types";
import type { Status } from "@/lib/scoring/results";

export type Box = {
  href: string; icon: IconName; label: string; value: string; note?: string;
  /** Dark, sun-yellow or a daily-card colour; plain white otherwise. */
  look?: "dark" | "sun" | Kind;
  tone?: Status;
  wide?: boolean;
};

/** The dashboard home: everything at a glance, each box a doorway to the full page. */
export function HomeBoxes({ boxes }: { boxes: Box[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {boxes.map((b) => {
        const kind = b.look && b.look !== "dark" && b.look !== "sun" ? KIND_LOOK[b.look] : null;
        const cls = b.look === "dark" ? "bg-[#0E2A24] text-white" : b.look === "sun" ? "bg-[#FFD166] text-[#10221D]" : kind ? `${kind.bg} ${kind.ink}` : "border border-line bg-surface text-ink";
        const chip = b.look === "dark" ? "bg-[#D9452B] text-white" : b.look === "sun" ? "bg-[#10221D]/10" : kind ? kind.soft : "bg-primary-soft text-primary";
        const soft = b.look || kind ? "opacity-75" : "text-muted";
        return (
          <li key={b.href + b.label} className={b.wide ? "col-span-2" : "min-w-0"}>
            <Link href={b.href} className={`group relative flex h-full min-h-[132px] flex-col overflow-hidden rounded-[24px] p-4 transition-transform hover:-translate-y-0.5 active:scale-[.98] md:p-5 ${cls}`}>
              {b.look === "dark" && <span className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-[#D9452B]/35 blur-3xl" aria-hidden="true" />}
              <span className="relative flex items-center justify-between gap-2">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${chip}`}><Icon name={b.icon} size={19} strokeWidth={2.2} /></span>
                {b.tone ? <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLE[b.tone].dot}`} aria-label={b.tone === "good" ? "Looking good" : b.tone === "check" ? "Worth a look" : "Needs action"} />
                  : <LinkIcon name="arrowRight" size={18} strokeWidth={2.2} className="opacity-50 transition-transform group-hover:translate-x-0.5" />}
              </span>
              <span className={`relative mt-3 block text-[13px] font-semibold ${soft}`}>{b.label}</span>
              <span className={`relative mt-0.5 block font-display leading-tight font-bold ${b.wide ? "text-[24px] md:text-[28px]" : "text-[20px] md:text-[22px]"}`}>{b.value}</span>
              {b.note && <span className={`relative mt-auto block pt-1.5 text-[13px] leading-snug ${soft}`}>{b.note}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
