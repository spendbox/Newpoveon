"use client";
import { useEffect } from "react";

/**
 * Turns the landing page's [data-card] sections into a stack of cards: each card sticks, and as the next
 * one slides over it, it shrinks a little, lifts and darkens. Photos marked [data-zoom] ease from a slight
 * zoom to normal as they arrive, and [.cs-rise] content rises in once its card is on screen.
 * Tall cards (phones) scroll through fully before they stick. Off with reduced motion.
 */
export function CardStack() {
  useEffect(() => {
    const root = document.documentElement;
    const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-card]"));
    if (!cards.length) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zooms = Array.from(document.querySelectorAll<HTMLElement>("[data-zoom]"));
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("cs-on")), { threshold: 0.15 });
    cards.forEach((c) => io.observe(c));
    // Anything already on screen shows at once.
    cards.forEach((c) => { if (c.getBoundingClientRect().top < innerHeight * 0.85) c.classList.add("cs-on"); });
    root.classList.add("cs-js");
    if (calm) return () => { io.disconnect(); root.classList.remove("cs-js"); };

    const fit = () => cards.forEach((c) => { c.style.top = `${Math.min(0, innerHeight - c.offsetHeight)}px`; });
    let raf = 0;
    const frame = () => {
      raf = 0;
      const vh = innerHeight;
      cards.forEach((c, i) => {
        const inn = c.firstElementChild as HTMLElement | null, nx = cards[i + 1];
        if (!inn) return;
        const p = nx ? Math.min(1, Math.max(0, 1 - nx.getBoundingClientRect().top / vh)) : 0;
        inn.style.transform = p ? `translateY(${(-p * 3).toFixed(2)}vh) scale(${(1 - p * 0.08).toFixed(4)})` : "";
        inn.style.borderRadius = p ? `${34 + p * 12}px` : "";
        const sh = inn.querySelector<HTMLElement>(":scope > .cs-shade");
        if (sh) sh.style.opacity = (p * 0.55).toFixed(3);
      });
      zooms.forEach((z) => {
        const q = Math.min(1, Math.max(0, 1 - z.getBoundingClientRect().top / vh));
        z.style.setProperty("--z", (1.16 - q * 0.16).toFixed(4));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const onResize = () => { fit(); frame(); };
    fit(); frame();
    const ro = new ResizeObserver(onResize); cards.forEach((c) => ro.observe(c));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => {
      io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll); removeEventListener("resize", onResize);
      root.classList.remove("cs-js");
      cards.forEach((c) => { c.style.top = ""; const inn = c.firstElementChild as HTMLElement | null; if (inn) { inn.style.transform = ""; inn.style.borderRadius = ""; } });
    };
  }, []);
  return null;
}
