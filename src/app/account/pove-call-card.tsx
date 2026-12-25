import Link from "next/link";
import { Pove } from "@/app/check/pove";
import { Icon } from "@/components/icons";

/** A way into talking to Pove, shown on Home. */
export function PoveCallCard() {
  return (
    <Link href="/account/dr-pove" className="mb-4 flex items-center gap-4 rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_70%,#136f58_140%)] p-4 text-white transition hover:shadow-[var(--shadow-md)]">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#eef3fb,#cfe3dc)]"><Pove size={44} doctor /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-semibold text-white/70">Not feeling well?</span>
        <span className="block font-display text-[17.5px] leading-tight font-bold">Talk to Pove</span>
        <span className="block text-[12.5px] text-white/80">Our AI health assistant. Speak, get guidance, know if you need a doctor.</span>
      </span>
      <Icon name="phone" size={22} strokeWidth={2.2} className="shrink-0" />
    </Link>
  );
}
