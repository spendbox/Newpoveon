import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AccountLink } from "./account-link";
import { Logo } from "./ui";
import { BackButton } from "./back-button";

export const WRAP = "mx-auto w-full max-w-6xl px-5 md:px-8";
export const EYEBROW = "text-[12px] font-semibold tracking-[0.18em] uppercase";
export const H2 = "text-[30.5px] leading-[1.04] font-bold tracking-[-0.02em] md:text-[46.5px]";

/** The dark top bar used on every public page: logo, two links and Log in / My dashboard. */
export function SiteHeader({ back = false, light = false }: { /** Show a back button before the logo (inner pages). */ back?: boolean; /** On a light page instead of a dark one. */ light?: boolean }) {
  const dim = light ? "text-muted hover:text-ink" : "text-white/70 hover:text-white";
  return (
    <header className={`${WRAP} flex items-center justify-between gap-3 py-5`}>
      <span className={`flex min-w-0 items-center gap-2 ${light ? "text-ink" : "text-white"}`}>
        {back && <BackButton className={light ? "-ml-2 border border-line-strong bg-surface text-ink hover:bg-surface-2" : "-ml-2 bg-white/10 text-white hover:bg-white/20"} />}
        <span className={back ? "hidden sm:inline" : ""}><Logo animate /></span>
      </span>
      <nav className="flex items-center gap-1" aria-label="Main">
        <Link href="/doctor" className={`hidden rounded-full px-3 py-2 text-[14px] font-medium md:inline-block ${dim}`}>Get help</Link>
        <Link href="/home-tests" className={`hidden rounded-full px-3 py-2 text-[14px] font-medium md:inline-block ${dim}`}>Lab tests</Link>
        <Link href="/medication" className={`hidden rounded-full px-3 py-2 text-[14px] font-medium lg:inline-block ${dim}`}>Medicines</Link>
        <Link href="/brain" className={`hidden rounded-full px-3 py-2 text-[14px] font-medium lg:inline-block ${dim}`}>Brain games</Link>
        <AccountLink className={light ? "text-[#161B22]" : "border-transparent! text-[#161B22]"} />
      </nav>
    </header>
  );
}

/**
 * The page top in Poveon's soft and calm style: a light page with a letter-spaced label, a large
 * headline, an intro and actions, and an optional photo in the same rounded frame used site-wide.
 */
export function PageHero({ eyebrow, title, intro, children, photo, size = "lg", back = true }: {
  eyebrow: string; title: ReactNode; intro?: ReactNode; children?: ReactNode;
  photo?: { src: string; alt: string; position?: string }; size?: "lg" | "md"; back?: boolean;
}) {
  return (
    <div>
      <SiteHeader back={back} light />
      <section className={`${WRAP} grid items-center gap-8 pt-4 pb-10 md:pt-10 md:pb-16 ${photo ? "md:grid-cols-[1.15fr_1fr] md:gap-14" : ""}`}>
        <div>
          <p className={`${EYEBROW} pv-rise text-muted`}>{eyebrow}</p>
          <h1 style={{ "--d": "80ms" } as React.CSSProperties} className={`pv-rise mt-4 font-bold tracking-[-0.03em] text-ink ${size === "lg" ? "text-[38.5px] leading-[1] md:text-[62.5px]" : "text-[32.5px] leading-[1.04] md:text-[50.5px]"}`}>{title}</h1>
          {intro && <div style={{ "--d": "180ms" } as React.CSSProperties} className="pv-rise mt-5 max-w-xl text-[15.5px] leading-relaxed text-muted md:text-[17.5px]">{intro}</div>}
          {children && <div style={{ "--d": "280ms" } as React.CSSProperties} className="pv-rise mt-8">{children}</div>}
        </div>
        {photo && (
          <div style={{ "--d": "200ms" } as React.CSSProperties} className="pv-zoom pv-photo aspect-[5/4]">
            <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 768px) 45vw, 100vw" className={`object-cover ${photo.position ?? ""}`} />
          </div>
        )}
      </section>
    </div>
  );
}
