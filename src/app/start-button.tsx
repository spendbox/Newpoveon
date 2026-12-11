"use client";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui";
import { loadProgress } from "@/lib/storage";

/** "Start my check", or "Carry on" if there's saved progress in this browser. */
const TONE = {
  brand: { main: "", second: "" },
  sun: { main: "bg-[#FFD166]! text-[#161B22]! hover:bg-[#FFC23D]!", second: "border-white/30! bg-transparent! text-white! hover:bg-white/10!" },
  ink: { main: "bg-[#161B22]! text-white! hover:bg-[#1D3A32]!", second: "border-[#161B22]/30! bg-transparent! text-[#161B22]! hover:bg-[#161B22]/5!" },
};

export function StartButton({ compact = false, tone = "brand" }: { compact?: boolean; tone?: keyof typeof TONE }) {
  const [resume, setResume] = useState<"none" | "progress" | "finished">("none");
  useEffect(() => {
    const p = loadProgress();
    // Reading browser storage has to happen after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (p) setResume(p.finished ? "finished" : Object.keys(p.answers).length ? "progress" : "none");
  }, []);
  return (
    <div className={`flex gap-3 ${compact ? "flex-col" : "flex-col sm:flex-row"}`}>
      <ButtonLink href="/check" iconRight="arrowRight" className={`flex-1 ${TONE[tone].main}`}>
        {resume === "progress" ? "Carry on" : "Start my check"}
      </ButtonLink>
      {resume === "finished" && !compact && (
        <ButtonLink href="/results" variant="secondary" className={`flex-1 ${TONE[tone].second}`}>My last results</ButtonLink>
      )}
    </div>
  );
}
