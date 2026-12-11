"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

/** Signed in: the Poveon login cookie is there (the same check the account button uses). */
export const looksSignedIn = () => typeof document !== "undefined" && /(?:^|; )sb-[^=]+-auth-token(?:\.0)?=/.test(document.cookie);

/**
 * The logo's link: the landing page for visitors, the dashboard for people who are logged in.
 */
export function HomeLink({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const [href, setHref] = useState("/");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the login cookie after mount
    if (looksSignedIn()) setHref("/account");
  }, []);
  return <Link href={href} className={className} aria-label={label}>{children}</Link>;
}
