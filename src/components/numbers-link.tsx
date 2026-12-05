import Link from "next/link";
import { Icon } from "@/components/icons";

/** A nudge to the shareable "body in numbers" card, with their personality (and birthday, if we have it) filled in. */
export function NumbersLink({ personality, dob }: { personality: string | null; dob?: unknown }) {
  const q = new URLSearchParams();
  if (personality) q.set("p", personality);
  if (typeof dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dob)) q.set("d", dob);
  return (
    <Link href={`/numbers${q.size ? `?${q}` : ""}`} className="group flex items-center gap-4 rounded-[var(--radius-xl)] bg-[#0E2A24] p-5 text-white">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D9452B]"><Icon name="heart" size={24} strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Your body in numbers</span>
        <span className="block text-[14px] text-white/70">How many times has your heart beaten? Get a card to share.</span>
      </span>
      <Icon name="arrowRight" size={20} strokeWidth={2.4} className="shrink-0 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
