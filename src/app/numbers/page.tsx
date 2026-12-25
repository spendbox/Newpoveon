import type { Metadata } from "next";
import { SiteHeader, WRAP } from "@/components/page-hero";
import { isSteps, validDob } from "@/lib/numbers";
import { lagosDay } from "@/lib/plan/engine";
import { NumbersMaker } from "./maker";

export const metadata: Metadata = {
  title: "My body in numbers",
  description: "How many times has your heart beaten? How far have you walked? Find out in 30 seconds and get a card to share.",
};

/** Public: a 30-second, no-sign-up look at your lifetime numbers, and a card to share. Never shows age, risk or scores. */
export default async function NumbersPage({ searchParams }: PageProps<"/numbers">) {
  const q = await searchParams;
  const one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
  const today = lagosDay();
  const s = one("s"), z = Number(one("z")), h = Number(one("h"));
  return (
    <main className="w-full min-w-0">
      <div className="bg-[#161B22] text-white">
        <SiteHeader back />
        <section className={`${WRAP} pt-4 pb-24 md:pt-10 md:pb-28`}>
          <p className="text-[13px] font-semibold text-[#8FD3BF]">Your body in numbers</p>
          <h1 className="mt-2 max-w-3xl text-[38.5px] leading-[1] font-bold tracking-[-0.03em] md:text-[62.5px]">
            How many times has your heart <span className="text-[#FFD166]">beaten?</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] text-white/75 md:text-[17.5px]">Heartbeats, breaths, sleep, how far you&apos;ve walked and more. Worked out stage by stage from your birthday and your habits. 30 seconds, no sign-up.</p>
        </section>
      </div>
      <NumbersMaker today={today} initial={{
        dob: validDob(one("d"), today) ? one("d") : "", name: one("n").slice(0, 16),
        steps: isSteps(s) ? s : "some", sleep: z >= 4 && z <= 10 ? z : 7, height: h >= 120 && h <= 220 ? String(h) : "",
      }} />
    </main>
  );
}
