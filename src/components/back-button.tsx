"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";

const KEY = "poveon.trail.v1";
const read = (): string[] => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; }
};
const signedIn = () => /(?:^|; )sb-[^=]+-auth-token(?:\.0)?=/.test(document.cookie);

/**
 * Remembers the pages visited on Poveon in this tab (put once in the root layout), so the back
 * button knows whether there's a Poveon page to go back to.
 */
export function NavTrail() {
  const path = usePathname();
  useEffect(() => {
    try {
      const trail = read();
      if (trail[trail.length - 2] === path) trail.pop(); // went back
      else if (trail[trail.length - 1] !== path) trail.push(path);
      sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-30)));
    } catch {}
  }, [path]);
  return null;
}

/**
 * Goes back to the previous Poveon page. If there isn't one (they arrived from a shared link or an
 * email, or opened the page directly), it goes to `fallback` instead, and never off Poveon.
 * Signed-in people go to their dashboard rather than the landing page.
 */
export function BackButton({ fallback = "/", label = "Back", className = "" }: { fallback?: string; label?: string; className?: string }) {
  const router = useRouter();
  function go() {
    const trail = read();
    if (trail.length > 1 && history.length > 1) { router.back(); return; }
    const home = signedIn() ? "/account" : "/";
    router.push(fallback === "/" ? home : fallback);
  }
  return (
    <button type="button" onClick={go} className={`flex h-10 items-center gap-1.5 rounded-full pr-3 pl-2 text-[15px] font-semibold whitespace-nowrap ${className}`}>
      <Icon name="arrowLeft" size={18} strokeWidth={2.4} /> {label}
    </button>
  );
}
