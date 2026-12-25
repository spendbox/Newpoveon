"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

/** Brand marks, drawn simply (white on the brand colour). */
const MARKS = {
  facebook: <path d="M15.1 8.6h-1.9c-.5 0-.9.4-.9.9v1.7h2.8l-.4 2.8h-2.4V21H9.4v-7h-2.3v-2.8h2.3V9.3c0-2.3 1.4-3.6 3.4-3.6.9 0 1.8.1 2.3.2z" fill="#fff" />,
  x: <path d="M16.9 5.5h2.3l-5 5.7 5.9 7.8h-4.6l-3.6-4.7-4.1 4.7H5.5l5.3-6.1-5.7-7.4h4.7l3.3 4.3zm-.8 12.1h1.3L8.9 6.8H7.5z" fill="#fff" />,
  telegram: <path d="M5.4 11.6 17 7.1c.6-.2 1.1.1.9.9l-2 9.3c-.1.7-.5.8-1.1.5l-3-2.2-1.4 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5.1c.2-.2 0-.3-.4-.1l-6.9 4.4-3-.9c-.6-.2-.7-.6.1-.9z" fill="#fff" />,
};

type Btn = { key: string; label: string; bg: string; href?: string; onClick?: () => void; icon: React.ReactNode };

/**
 * Share a fun result anywhere: WhatsApp, Facebook, X, Telegram, copy the link, or "More" (the phone's
 * own share menu, which covers Instagram, Snapchat, TikTok and the rest). Only ever used for playful
 * things like the personality or heartbeat count, never a health risk.
 */
export function ShareRow({ text, url, dark = false, label = "Share on" }: { text: string; url: string; dark?: boolean; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCanNative(typeof navigator !== "undefined" && !!navigator.share), []);
  const e = encodeURIComponent;
  const full = `${text} ${url}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(full); } catch {
      const t = document.createElement("textarea"); t.value = full; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const more = async () => { try { await navigator.share({ text, url }); } catch {} };

  const btns: Btn[] = [
    { key: "wa", label: "WhatsApp", bg: "#1FA855", href: `https://wa.me/?text=${e(full)}`, icon: <Icon name="whatsapp" size={20} /> },
    { key: "fb", label: "Facebook", bg: "#1877F2", href: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`, icon: <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{MARKS.facebook}</svg> },
    { key: "x", label: "X", bg: "#000000", href: `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}`, icon: <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{MARKS.x}</svg> },
    { key: "tg", label: "Telegram", bg: "#229ED9", href: `https://t.me/share/url?url=${e(url)}&text=${e(text)}`, icon: <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{MARKS.telegram}</svg> },
    { key: "copy", label: copied ? "Copied!" : "Copy link", bg: dark ? "rgba(255,255,255,0.16)" : "#E7EEEB", onClick: copy, icon: <Icon name={copied ? "check" : "link"} size={19} strokeWidth={2.2} className={dark ? "text-white" : "text-ink"} /> },
    ...(canNative ? [{ key: "more", label: "More", bg: dark ? "rgba(255,255,255,0.16)" : "#E7EEEB", onClick: more, icon: <Icon name="share" size={19} strokeWidth={2.2} className={dark ? "text-white" : "text-ink"} /> }] : []),
  ];

  return (
    <div>
      <p className={`text-[12.5px] font-semibold ${dark ? "text-white/70" : "text-muted"}`}>{label}</p>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-2">
        {btns.map((b) => {
          const inner = (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-full transition-transform group-hover:scale-105" style={{ background: b.bg }}>{b.icon}</span>
              <span className={`text-[11px] font-medium whitespace-nowrap ${dark ? "text-white/80" : "text-muted"}`} aria-live={b.key === "copy" ? "polite" : undefined}>{b.label}</span>
            </>
          );
          const cls = "group flex w-14 flex-col items-center gap-1";
          return (
            <li key={b.key}>
              {b.href
                ? <a href={b.href} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`Share on ${b.label}`}>{inner}</a>
                : <button type="button" onClick={b.onClick} className={cls} aria-label={b.key === "more" ? "More ways to share" : "Copy the link"}>{inner}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
