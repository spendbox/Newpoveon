"use client";
import { useEffect, useState } from "react";

/** A little repeating drawing for a chat background, as a CSS url(). */
const pattern = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'>${svg}</svg>`)}")`;

const doodles = (c: string, o = 0.5) => pattern(`<g fill='none' stroke='${c}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' opacity='${o}'>
  <path d='M22 30s-8-4.5-8-10a4 4 0 0 1 8-1.5 4 4 0 0 1 8 1.5c0 5.5-8 10-8 10z'/>
  <path d='M88 14c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z'/>
  <path d='M70 68a9 9 0 1 0 8 13 7 7 0 0 1-8-13z'/>
  <path d='M18 86c8-8 18-6 20 0-6 6-14 6-20 0zM18 86l14-2'/>
  <path d='M100 96h10M105 91v10'/><circle cx='52' cy='40' r='2'/><circle cx='104' cy='56' r='1.6'/><circle cx='44' cy='104' r='1.6'/></g>`);

export type ChatTheme = {
  id: string; label: string;
  /** The chat background. */
  bg: string;
  /** Pove's bubbles. */
  bot: string; botText: string;
  /** Your bubbles. */
  me: string; meText: string;
  /** Small text on the background (dates, "saved"). */
  meta: string;
  dark?: boolean;
};

export const CHAT_THEMES: ChatTheme[] = [
  { id: "calm", label: "Calm", bg: `${doodles("#9fb0c8", 0.35)}, #E9EEF5`, bot: "#FFFFFF", botText: "#161B22", me: "#136F58", meText: "#FFFFFF", meta: "#59616D" },
  { id: "mint", label: "Mint", bg: `${doodles("#5fae93", 0.35)}, #DDEFE7`, bot: "#FFFFFF", botText: "#161B22", me: "#0F5E4A", meText: "#FFFFFF", meta: "#3E5A50" },
  { id: "sunny", label: "Sunny", bg: `${doodles("#e0a93a", 0.35)}, #FFF1CF`, bot: "#FFFFFF", botText: "#161B22", me: "#161B22", meText: "#FFFFFF", meta: "#6B5A2E" },
  { id: "blush", label: "Blush", bg: `${doodles("#e0848a", 0.32)}, #FBE6E3`, bot: "#FFFFFF", botText: "#161B22", me: "#B8433A", meText: "#FFFFFF", meta: "#7A4B47" },
  { id: "sky", label: "Sky", bg: "linear-gradient(180deg, #DCE8FA 0%, #F1F5FC 100%)", bot: "#FFFFFF", botText: "#161B22", me: "#3D63A8", meText: "#FFFFFF", meta: "#4D5B73" },
  { id: "plain", label: "Plain", bg: "#F3F5F8", bot: "#FFFFFF", botText: "#161B22", me: "#136F58", meText: "#FFFFFF", meta: "#59616D" },
  { id: "night", label: "Night", bg: `${doodles("#5b7fbf", 0.4)}, #0F1A24`, bot: "#1F2C38", botText: "#F3F5F8", me: "#1E8A6E", meText: "#FFFFFF", meta: "#9AA8B6", dark: true },
];

const KEY = "poveon.chat-theme.v1";

/** The chosen chat background, remembered on this phone. */
export function useChatTheme(): [ChatTheme, (id: string) => void] {
  const [id, setId] = useState("calm");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && CHAT_THEMES.some((t) => t.id === saved)) setId(saved);
    } catch { /* private mode */ }
  }, []);
  const choose = (next: string) => {
    setId(next);
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
  };
  return [CHAT_THEMES.find((t) => t.id === id) ?? CHAT_THEMES[0], choose];
}
