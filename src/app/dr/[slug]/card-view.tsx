"use client";
import { useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";
import { LoginForm } from "@/app/login/login-form";
import { useRouter } from "@/lib/router";
import { DOCTOR_AGREE_LABEL, DOCTOR_AGREEMENT } from "@/lib/doctors/util";
import { joinCardAction } from "./actions";

interface Pub { name: string; specialty: string | null; clinic: string | null; bio: string | null; licence: string | null; fee: number | null; accepting: boolean }
type State = "anon" | "signed" | "joined";

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

export function CardView({ slug, doctor, state, linkId }: { slug: string; doctor: Pub; state: State; linkId: string | null }) {
  const router = useRouter();
  const calm = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const done = joined ?? linkId;
  function join() {
    setError(null);
    start(async () => {
      const r = await joinCardAction(slug, agreed);
      if (r.error) setError(r.error);
      else if (r.linkId) setJoined(r.linkId);
    });
  }
  const rise = (i: number) => (calm ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.35 + i * 0.12, type: "spring" as const, stiffness: 140, damping: 18 } });

  return (
    <main className="relative mx-auto w-full max-w-[520px] overflow-hidden px-5 pt-5 pb-20">
      <Logo />

      {/* The card */}
      <motion.section
        initial={calm ? false : { opacity: 0, y: 60, rotateX: 25, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 90, damping: 14 }}
        style={{ transformPerspective: 900 }}
        className="relative mt-6 overflow-hidden rounded-[var(--radius-xl)] bg-[linear-gradient(135deg,#1d2a4d_0%,#24396b_55%,#136f58_130%)] p-6 pt-7 text-white shadow-[0_24px_60px_-20px_rgba(29,42,77,0.7)]"
        aria-label={`Dr ${doctor.name}`}
      >
        <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.22),transparent_70%)]" />
        <span aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(19,111,88,0.55),transparent_70%)]" />
        {!calm && [0, 1, 2, 3, 4, 5].map((i) => (
          <motion.span key={i} aria-hidden className="absolute rounded-full bg-white/10"
            style={{ width: 8 + (i % 3) * 6, height: 8 + (i % 3) * 6, left: `${12 + i * 15}%`, top: `${10 + ((i * 37) % 70)}%` }}
            animate={{ y: [0, -14, 0], opacity: [0.2, 0.7, 0.2] }} transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }} />
        ))}
        <div className="relative flex items-center gap-4">
          <div className="relative h-[84px] w-[84px] shrink-0">
            {!calm && [0, 1].map((i) => <motion.span key={i} aria-hidden className="absolute inset-0 rounded-full border-2 border-white/40" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 1.1, ease: "easeOut" }} />)}
            <motion.span initial={calm ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25, type: "spring", stiffness: 160, damping: 12 }}
              className="relative flex h-full w-full items-center justify-center rounded-full bg-white font-display text-[30px] font-bold text-night">{initials(doctor.name)}</motion.span>
          </div>
          <div className="min-w-0">
            <motion.p {...rise(0)} className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">Your doctor</motion.p>
            <motion.h1 {...rise(1)} className="font-display text-[28px] leading-tight font-bold">Dr {doctor.name}</motion.h1>
            {doctor.specialty && <motion.p {...rise(2)} className="text-[16px] text-white/85">{doctor.specialty}</motion.p>}
          </div>
        </div>
        <motion.div {...rise(3)} className="relative mt-5 flex flex-wrap gap-2 text-[13px] font-semibold">
          {doctor.clinic && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5"><Icon name="location" size={14} strokeWidth={2} />{doctor.clinic}</span>}
          {doctor.licence && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5"><Icon name="shield" size={14} strokeWidth={2} />Licence {doctor.licence}</span>}
          {doctor.fee ? <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5"><Icon name="coin" size={14} strokeWidth={2} />Consultation ₦{doctor.fee.toLocaleString("en-NG")}</span> : null}
        </motion.div>
        {doctor.bio && <motion.p {...rise(4)} className="relative mt-4 text-[15px] leading-relaxed text-white/85">{doctor.bio}</motion.p>}
      </motion.section>

      {/* What you get */}
      <ul className="mt-5 flex flex-col gap-2">
        {[
          { icon: "chat" as const, t: "Message your doctor", d: "Type what is wrong, ask a question, or request an appointment." },
          { icon: "shield" as const, t: "You stay in charge", d: "Share your health check only if you want to. Stop any time." },
          { icon: "heart" as const, t: "Free to join", d: doctor.fee ? "You only pay if you book a consultation, and you are asked first." : "No cost to join." },
        ].map((x, i) => (
          <motion.li key={x.t} {...rise(5 + i)} className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-brand"><Icon name={x.icon} size={20} strokeWidth={2} /></span>
            <span><b className="block text-[15.5px]">{x.t}</b><span className="text-[14px] text-muted">{x.d}</span></span>
          </motion.li>
        ))}
      </ul>

      {/* The action */}
      <div className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" initial={calm ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[var(--radius-xl)] bg-good-bg p-6 text-center text-good-text">
              <div className="mx-auto flex h-24 items-center justify-center gap-0" aria-hidden>
                <motion.span initial={calm ? false : { x: -70 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="flex h-14 w-14 items-center justify-center rounded-full bg-white font-bold text-night">You</motion.span>
                <svg width="64" height="14" viewBox="0 0 64 14"><motion.path d="M0 7h64" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 6" initial={calm ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.5 }} /></svg>
                <motion.span initial={calm ? false : { x: 70 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="flex h-14 w-14 items-center justify-center rounded-full bg-night font-bold text-white">{initials(doctor.name)}</motion.span>
              </div>
              <motion.div initial={calm ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: "spring", stiffness: 260, damping: 12 }} className="mx-auto mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-good-text text-white"><Icon name="check" size={22} strokeWidth={3} /></motion.div>
              <h2 className="mt-3 text-[22px] font-bold">Dr {doctor.name} is in your network</h2>
              <p className="mt-1 text-[15px]">You can message them and choose what to share.</p>
              <Link href={`/account/doctors/${done}`} className="mt-4 flex min-h-[54px] items-center justify-center rounded-full bg-ink px-6 text-[17px] font-semibold text-white">Open my conversation</Link>
            </motion.div>
          ) : !doctor.accepting ? (
            <motion.p key="closed" className="rounded-[var(--radius-lg)] bg-surface-2 p-5 text-center text-[15px] text-muted">Dr {doctor.name} isn&apos;t taking new patients right now.</motion.p>
          ) : !open ? (
            <motion.button key="cta" type="button" onClick={() => setOpen(true)} whileTap={{ scale: 0.97 }}
              animate={calm ? undefined : { boxShadow: ["0 0 0 0 rgba(22,27,34,0.35)", "0 0 0 16px rgba(22,27,34,0)"] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[18px] font-semibold text-white">
              <Icon name="plus" size={20} strokeWidth={2.5} />Add Dr {doctor.name} to my network
            </motion.button>
          ) : state === "anon" ? (
            <motion.div key="login" initial={calm ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              <h2 className="text-xl font-semibold">First, who are you?</h2>
              <p className="mt-1 mb-4 text-[15px] text-muted">Use your email. We&apos;ll send a code. It&apos;s free and takes a minute.</p>
              <LoginForm next={`/dr/${slug}`} onDone={() => router.refresh()} />
            </motion.div>
          ) : (
            <motion.div key="agree" initial={calm ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
              <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5">
                <h2 className="text-xl font-semibold">Before you join, in plain words</h2>
                <div className="mt-3 flex flex-col gap-4">
                  {DOCTOR_AGREEMENT.map((p) => (
                    <section key={p.title}><h3 className="text-[15px] font-semibold">{p.title}</h3><ul className="mt-1 list-disc pl-5 text-[15px] text-muted">{p.points.map((x) => <li key={x}>{x}</li>)}</ul></section>
                  ))}
                </div>
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
                <span>{DOCTOR_AGREE_LABEL(`Dr ${doctor.name}`)}</span>
              </label>
              {error && <p role="alert" className="text-[14px] font-semibold text-act-text">{error}</p>}
              <button disabled={!agreed || pending} onClick={join} className="flex min-h-[54px] items-center justify-center rounded-full bg-ink px-6 text-[17px] font-semibold text-white disabled:opacity-50">{pending ? "Adding…" : `Add Dr ${doctor.name}`}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-6 text-center text-[12.5px] text-subtle">Poveon does not replace seeing a doctor in person. In an emergency, call 112.</p>
    </main>
  );
}
