"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Signed in: the Poveon login cookie is there (the server still checks it properly). A guest who paid
 * for Dr. Pove without an account has a session too, but isn't signed in.
 */
export function looksSignedIn(): boolean {
  if (typeof document === "undefined") return false;
  const parts = document.cookie.split("; ").filter((c) => /^sb-[^=]+-auth-token(?:\.\d+)?=/.test(c))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  if (!parts.length) return false;
  try {
    // The session is kept as "base64-" plus the session, sometimes split over several cookies.
    let v = decodeURIComponent(parts.map((c) => c.slice(c.indexOf("=") + 1)).join(""));
    if (v.startsWith("base64-")) v = atob(v.slice(7).replace(/-/g, "+").replace(/_/g, "/"));
    return !JSON.parse(v)?.user?.is_anonymous;
  } catch {
    return true;
  }
}

/** Where "home" is right now: the dashboard when logged in, the landing page otherwise. */
export const homeHref = () => (looksSignedIn() ? "/account" : "/");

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
