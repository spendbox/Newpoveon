import type { Metadata } from "next";
import { BodyMap } from "@/components/body-map";
import { PageHero, WRAP } from "@/components/page-hero";

export const metadata: Metadata = { title: "Health guides", description: "What each part of your Poveon check means and how to improve it." };

export default function LearnIndex() {
  return (
    <main className="w-full pb-20">
      <PageHero size="md" eyebrow="Health guides" title={<>What we check, <span className="text-[#FFD166]">in plain words.</span></>}
        intro="Tap a part of the body to see what we check, what your result means and how to improve it." />
      <div className={`${WRAP} mt-12 md:mt-16`}><BodyMap mode="explore" /></div>
    </main>
  );
}
