"use client";
import { useEffect } from "react";

/**
 * Makes the page's [data-reveal] blocks rise in as they scroll into view ([data-reveal="stagger"] reveals
 * its children one after another). Without JavaScript, or with reduced motion, everything simply shows.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    for (const el of els) {
      if (el.dataset.reveal !== "stagger") continue;
      Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--rd", `${Math.min(i, 6) * 0.09}s`));
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    // Anything already on screen shows at once; the rest waits below the fold.
    const vh = window.innerHeight;
    for (const el of els) {
      if (el.getBoundingClientRect().top < vh * 0.9) el.classList.add("is-in");
      io.observe(el);
    }
    document.documentElement.classList.add("reveal-on");
    return () => { io.disconnect(); document.documentElement.classList.remove("reveal-on"); };
  }, []);
  return null;
}
