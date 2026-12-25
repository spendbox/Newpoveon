"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { site } from "@/config/site";
import { cardImage, PERSONALITIES, shareText, type PersonalityId } from "@/lib/personality";
import { whatsappShareLink } from "@/lib/whatsapp";
import { Icon } from "./icons";
import { ShareRow } from "./share-row";

/**
 * Share the card image itself. On phones this opens the share sheet with the picture attached, so
 * people can post it straight to WhatsApp Status. Elsewhere: download the picture and open WhatsApp
 * with the message, so they can attach it.
 */
async function shareCard(id: PersonalityId): Promise<"shared" | "fallback" | "cancelled"> {
  const text = shareText(id, site.siteUrl);
  try {
    const blob = await (await fetch(cardImage(id))).blob();
    const file = new File([blob], `poveon-${id}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return "shared";
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
  }
  const a = document.createElement("a");
  a.href = cardImage(id);
  a.download = `poveon-${id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.open(whatsappShareLink(text), "_blank", "noopener");
  return "fallback";
}

function Buttons({ id, dark = false }: { id: PersonalityId; dark?: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "fallback">("idle");
  const go = async () => {
    setState("busy");
    const r = await shareCard(id);
    setState(r === "fallback" ? "fallback" : "idle");
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={go} disabled={state === "busy"}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#1FA855] px-5 text-[14px] font-semibold whitespace-nowrap text-white hover:opacity-90 disabled:opacity-60">
          <Icon name="whatsapp" size={20} /> {state === "busy" ? "Opening…" : "Share to WhatsApp"}
        </button>
        <a href={cardImage(id)} download={`poveon-${id}.png`}
          className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border px-4 text-[14px] font-semibold whitespace-nowrap ${dark ? "border-white/30 text-white hover:bg-white/10" : "border-line bg-surface hover:bg-surface-2"}`}>
          <Icon name="download" size={18} strokeWidth={2.2} /> Save image
        </a>
      </div>
      <div className="mt-2"><ShareRow text={`I'm ${PERSONALITIES[id].name}! What's your health personality? Find out on Poveon:`} url={`${site.siteUrl}/personality/${id}`} dark={dark} label="Or share the link on" /></div>
      {state === "fallback" && (
        <p className={`text-[12.5px] ${dark ? "text-white/75" : "text-muted"}`} role="status">
          Your card is saved. Attach it in WhatsApp, or post it to your Status.
        </p>
      )}
    </div>
  );
}

/** The big reveal, straight after the check: the card, then share buttons. */
export function PersonalityReveal({ id }: { id: PersonalityId }) {
  const p = PERSONALITIES[id];
  const reduce = useReducedMotion();
  return (
    <section className="mt-4 overflow-hidden rounded-[var(--radius-xl)] bg-ink p-5 text-white md:p-7" aria-labelledby="persona-title">
      <div className="grid items-center gap-6 md:grid-cols-[260px_1fr]">
        <motion.img
          src={cardImage(id)} alt={`${p.name}: ${p.tagline}`} width={1080} height={1920}
          className="mx-auto w-[220px] rounded-[18px] shadow-[0_18px_40px_rgba(0,0,0,0.35)] md:w-[260px]"
          initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 14, delay: 0.2 }}
        />
        <div>
          <p className="text-[12.5px] font-semibold tracking-[0.08em] text-primary-soft uppercase">Your health personality</p>
          <h2 id="persona-title" className="mt-1 text-[30.5px] leading-tight font-bold text-white md:text-[38.5px]">You&apos;re {p.name}!</h2>
          <p className="mt-2 text-[15px] text-white/80">{p.tagline}</p>
          <p className="mt-3 text-[13px] text-white/70">Your superpower: <b className="text-white">{p.power}</b></p>
          <div className="mt-5"><Buttons id={id} dark /></div>
          <p className="mt-4 text-[12.5px] text-white/60">Your card shows your personality only. Your health results stay private to you.</p>
        </div>
      </div>
    </section>
  );
}

/** A smaller card for the dashboard. */
export function PersonalityTile({ id }: { id: PersonalityId }) {
  const p = PERSONALITIES[id];
  return (
    <section className="mb-6 flex flex-col gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4 sm:flex-row sm:items-center" aria-labelledby="persona-tile">
      <Link href="/account/personality" className="mx-auto shrink-0 sm:mx-0">
        <Image src={cardImage(id, true)} alt={`${p.name} card`} width={540} height={960} className="w-[108px] rounded-xl shadow-[var(--shadow-md)]" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold tracking-[0.08em] text-primary uppercase">Your health personality</p>
        <h2 id="persona-tile" className="mt-0.5 text-[20.5px] leading-tight font-semibold">{p.name}</h2>
        <p className="mt-1 text-[13px] text-muted">{p.tagline} Share your card on WhatsApp and see what your friends get.</p>
        <div className="mt-3"><Buttons id={id} /></div>
      </div>
    </section>
  );
}

export { Buttons as PersonalityButtons };
