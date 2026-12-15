import Link from "next/link";
import { DrPoveBust } from "@/components/doctor-scenes";
import { Icon } from "@/components/icons";

/** A way into talking to Dr Pove, shown on Home. */
export function PoveCallCard() {
  return (
    <Link href="/account/dr-pove" className="mb-4 flex items-center gap-4 rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_70%,#136f58_140%)] p-4 text-white transition hover:shadow-[var(--shadow-md)]">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#dfe6f3]"><DrPoveBust className="h-full w-full" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-white/70">Not feeling well?</span>
        <span className="block font-display text-[19px] leading-tight font-bold">Talk to Dr Pove</span>
        <span className="block text-[13px] text-white/80">Our AI clinician. Speak, get guidance, know if you need a doctor.</span>
      </span>
      <Icon name="phone" size={22} strokeWidth={2.2} className="shrink-0" />
    </Link>
  );
}
