"use client";
import { useEffect } from "react";

/** Starts the PDF download once, right after a prescription is saved. */
export function AutoDownload({ href }: { href: string }) {
  useEffect(() => {
    const key = `rx-dl:${href}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const a = document.createElement("a");
    a.href = href;
    a.click();
  }, [href]);
  return null;
}
