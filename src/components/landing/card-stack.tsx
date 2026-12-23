"use client";
import { useEffect } from "react";

/**
 * Gentle reveal for the landing page: content marked [.cs-rise] fades up once its section comes on screen.
 * Sections scroll normally (no sticking, shrinking or zooming). Off with reduced motion.
 */
export function CardStack() {
  useEffect(() => {
    const root = document.documentElement;
    const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-card]"));
    if (!cards.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("cs-on"); io.unobserve(e.target); } }), { threshold: 0.12 });
    cards.forEach((c) => { if (c.getBoundingClientRect().top < innerHeight * 0.9) c.classList.add("cs-on"); else io.observe(c); });
    root.classList.add("cs-js");
    return () => { io.disconnect(); root.classList.remove("cs-js"); };
  }, []);
  return null;
}
