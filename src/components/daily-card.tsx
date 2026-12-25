import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { CardVideo } from "@/components/video/card-video";
import { KIND_LABEL, TOPIC_LABEL, TOPIC_PAYOFF, type Card, type Kind } from "@/lib/cards/types";

/** A card as it travels to the browser: the card, plus the private reason it was picked (if any). */
export type CardView = Pick<Card, "id" | "kind" | "topic" | "title" | "body" | "why"> & { reason: string | null };

export const KIND_LOOK: Record<Kind, { bg: string; ink: string; soft: string; icon: IconName }> = {
  habit: { bg: "bg-[#FFD166]", ink: "text-[#161B22]", soft: "bg-[#161B22]/8", icon: "target" },
  swap: { bg: "bg-[#8FD3BF]", ink: "text-[#161B22]", soft: "bg-[#161B22]/8", icon: "veg" },
  win: { bg: "bg-[#D9452B]", ink: "text-white", soft: "bg-white/12", icon: "sun" },
  fact: { bg: "bg-[#1D2A4D]", ink: "text-white", soft: "bg-white/10", icon: "question" },
  challenge: { bg: "bg-[#161B22]", ink: "text-white", soft: "bg-white/10", icon: "trophy" },
  check: { bg: "bg-white ring-1 ring-[#161B22]/12", ink: "text-[#161B22]", soft: "bg-[#161B22]/6", icon: "shield" },
};

/**
 * One card, big and bold. The "why for you" line is only passed in on the person's own pages,
 * never on the public card page, so shared cards never say anything about anyone's health.
 * Each card has a short video (`video`), made from its own words and a recorded voice.
 */
export function DailyCard({ card, footer, showReason = true, video = true, className = "" }: { card: CardView; footer?: ReactNode; showReason?: boolean; video?: boolean; className?: string }) {
  const look = KIND_LOOK[card.kind];
  return (
    <article className={`flex flex-col rounded-[28px] p-6 shadow-[0_10px_30px_rgba(16,34,29,0.12)] ${look.bg} ${look.ink} ${className}`} aria-label={card.title}>
      <div className="flex items-center justify-between gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold tracking-[0.06em] whitespace-nowrap uppercase ${look.soft}`}>
          <Icon name={look.icon} size={14} strokeWidth={2.4} /> {KIND_LABEL[card.kind]}
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[12px] font-semibold opacity-70">{TOPIC_LABEL[card.topic]}</span>
          {video && <CardVideo card={card} />}
        </span>
      </div>
      <h3 className="mt-5 font-display text-[26.5px] leading-[1.08] font-bold tracking-[-0.01em]">{card.title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed opacity-90">{card.body}</p>
      <div className="mt-5 border-t border-current/15 pt-4">
        <p className="text-[12px] font-bold tracking-[0.08em] uppercase opacity-60">Why it works</p>
        <p className="mt-1 text-[14px] leading-snug opacity-90">{card.why}</p>
        <p className="mt-3 text-[12px] font-bold tracking-[0.08em] uppercase opacity-60">What you get back</p>
        <p className="mt-1 text-[14px] leading-snug font-semibold">{TOPIC_PAYOFF[card.topic]}</p>
      </div>
      {showReason && card.reason && (
        <p className={`mt-4 flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug font-semibold ${look.soft}`}>
          <Icon name="user" size={16} strokeWidth={2.2} className="mt-0.5 shrink-0" />
          <span><span className="opacity-70">Picked for you: </span>{card.reason}</span>
        </p>
      )}
      {footer && <div className="mt-auto pt-5">{footer}</div>}
    </article>
  );
}
