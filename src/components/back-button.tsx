"use client";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";

/**
 * Goes back to where they came from on this site, or to `fallback` if they arrived from elsewhere
 * (a shared link, an email) so the button never takes them off Poveon.
 */
export function BackButton({ fallback = "/", label = "Back", className = "" }: { fallback?: string; label?: string; className?: string }) {
  const router = useRouter();
  function go() {
    const fromHere = typeof document !== "undefined" && document.referrer.startsWith(location.origin);
    if (fromHere && history.length > 1) router.back();
    else router.push(fallback);
  }
  return (
    <button type="button" onClick={go} className={`flex h-10 items-center gap-1.5 rounded-full pr-3 pl-2 text-[15px] font-semibold whitespace-nowrap ${className}`}>
      <Icon name="arrowLeft" size={18} strokeWidth={2.4} /> {label}
    </button>
  );
}
