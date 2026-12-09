"use client";
import { useRouter as useNextRouter } from "next/navigation";
import { useMemo } from "react";
import { startNavProgress } from "@/components/nav-progress";

/**
 * Next's router, but going to another page also starts the loading bar, so there's no silent gap
 * between a button finishing its work and the next page appearing.
 */
export function useRouter() {
  const r = useNextRouter();
  return useMemo(() => ({
    ...r,
    push: (...a: Parameters<typeof r.push>) => { startNavProgress(); r.push(...a); },
    replace: (...a: Parameters<typeof r.replace>) => { startNavProgress(); r.replace(...a); },
  }), [r]);
}
