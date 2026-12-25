import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { DnaHelix } from "./dna-helix";

/**
 * The Biological Age Check, teased on public pages as one of the things inside a Poveon account.
 * No price and no booking here: that's only in the dashboard, after logging in.
 * A light, frosted panel (big boxes stay light), with a small dark button.
 */
export function BioAgeTeaser({ loggedIn, id, className = "", photo }: { loggedIn: boolean; id?: string; className?: string; photo?: { src: string; alt: string } }) {
  const facts: [IconName, string][] = [["flask", "One home blood test"], ["dna", "Your body's real age"], ["target", "What's adding or taking away years"]];
  const button = "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-primary-hover";
  return (
    <section id={id} className={`scroll-mt-6 ${className}`} aria-labelledby="bio-teaser">
      <div className={`relative grid overflow-hidden rounded-[32px] border border-white bg-surface/75 shadow-[var(--shadow-sm)] ${photo ? "gap-2 p-2 md:grid-cols-[1.35fr_1fr]" : ""}`}>
        {photo && (
          <div className="pv-photo order-first min-h-[240px] rounded-[26px] md:order-last md:min-h-full">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover object-top" />
          </div>
        )}
        <div className="relative flex items-center gap-6 p-5 md:p-9">
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-calm-blue-soft px-3 py-1 text-[12.5px] font-semibold text-ink">
              <Icon name="lock" size={13} strokeWidth={2.4} /> Inside your Poveon account
            </p>
            <h2 id="bio-teaser" className="mt-4 text-[28.5px] leading-[1.08] font-bold text-ink md:text-[40.5px]">
              Are you a <span className="whitespace-nowrap">30-year-old</span> in a <span className="text-subtle"><span className="whitespace-nowrap">50-year-old&apos;s</span> body?</span>
            </h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted md:text-[15.5px]">
              Our Biological Age Check shows how old your body really is, from routine blood results. It&apos;s one of the things waiting for you in Poveon.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {facts.map(([icon, text]) => (
                <li key={text} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink">
                  <Icon name={icon} size={15} strokeWidth={2.2} className="text-calm-blue" />{text}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              {loggedIn ? (
                <Link href="/account/bio-age" className={button}>See it in my dashboard <Icon name="arrowRight" size={18} strokeWidth={2.4} /></Link>
              ) : (
                <>
                  <Link href="/check" className={button}>Start with your health check <Icon name="arrowRight" size={18} strokeWidth={2.4} /></Link>
                  <Link href="/login?next=/account/bio-age" className="text-center text-[14px] font-semibold whitespace-nowrap text-muted underline-offset-4 hover:text-ink hover:underline">I have an account</Link>
                </>
              )}
            </div>
          </div>
          {!photo && <DnaHelix className="pointer-events-none hidden h-[220px] w-[100px] shrink-0 md:block" />}
        </div>
      </div>
    </section>
  );
}
