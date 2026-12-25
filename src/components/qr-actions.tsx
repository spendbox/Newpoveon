"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { whatsappShareLink } from "@/lib/whatsapp";

const btn = "flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-[14px] font-semibold hover:bg-ground";

/** Copy the card link, share it on WhatsApp, or save the QR picture. */
export function QrActions({ url, svgId, fileName, shareText }: { url: string; svgId: string; fileName: string; shareText: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copy this link", url); }
  }
  function save() {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 1024;
      const g = c.getContext("2d");
      if (!g) return;
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, 1024, 1024);
      c.toBlob((b) => {
        if (!b) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, "image/png");
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  }
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <button type="button" onClick={copy} className={btn}><Icon name="link" size={18} strokeWidth={2} />{copied ? "Copied!" : "Copy link"}</button>
      <a href={whatsappShareLink(`${shareText} ${url}`)} target="_blank" rel="noopener noreferrer" className={btn}><Icon name="whatsapp" size={18} strokeWidth={2} />WhatsApp</a>
      <button type="button" onClick={save} className={btn}><Icon name="download" size={18} strokeWidth={2} />Save QR picture</button>
    </div>
  );
}
