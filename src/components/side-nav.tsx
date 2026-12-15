"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Pove } from "@/app/check/pove";
import { PoveonMark } from "@/components/poveon-mark";
import { LinkIcon, SubmitButton } from "@/components/buttons";

export type NavGroup = { title: string; items: [href: string, label: string, icon: IconName][] };

/**
 * App menu: a sidebar on large screens, a hamburger with a slide-in drawer on phones.
 * Used by the admin area and by the signed-in dashboard.
 */
export function SideNav({ email, appName, badge, home, groups, tabs, center, logoutAction, logoutLabel = "Log out", menuTab = true, topBar = true, bareOnPhone = [] }: {
  email: string; appName: string; badge?: string; home: string; groups: NavGroup[]; tabs?: NavGroup["items"]; logoutAction: string; logoutLabel?: string;
  /** A big round button in the middle of the bottom bar (Dr Pove). */ center?: { href: string; label: string };
  /** Adds a "Menu" button to the bottom bar. The top bar always has one. */ menuTab?: boolean;
  /** Show the phone top bar (pages that bring their own header turn it off). */ topBar?: boolean;
  /** Pages (regular expressions, as text) where the phone bars are hidden, such as the full-screen chat with Pove. */ bareOnPhone?: string[];
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const bare = bareOnPhone.some((r) => new RegExp(r).test(path));
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the drawer after navigating
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  // The item just tapped looks chosen straight away, before its page has loaded.
  const [tapped, setTapped] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the page has changed
  useEffect(() => setTapped(null), [path]);
  const isActive = (href: string) => (tapped ? tapped === href : href === home ? path === home : path.startsWith(href));
  const tap = (href: string) => () => { if (!isActive(href)) setTapped(href); };
  const menu = (
    <nav aria-label="Menu" className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.title || "main"}>
          {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">{g.title}</p>}
          <ul className="flex flex-col gap-0.5">
            {g.items.map(([href, label, icon]) => (
              <li key={href}>
                <Link href={href} onClick={tap(href)} aria-current={isActive(href) ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-[15px] font-semibold transition-colors active:bg-line ${isActive(href) ? "bg-ink text-white" : "text-ink/80 hover:bg-ground"}`}>
                  <LinkIcon name={icon} size={18} strokeWidth={2} />{label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
  const footer = (
    <div className="border-t border-line pt-4">
      <p className="truncate px-3 text-xs text-subtle">{email}</p>
      <form action={logoutAction} method="post" className="mt-2">
        <SubmitButton className="!justify-start flex min-h-[44px] w-full gap-3 rounded-lg px-3 text-[15px] font-semibold text-ink/80 hover:bg-ground">
          <Icon name="arrowLeft" size={18} strokeWidth={2} /> {logoutLabel}
        </SubmitButton>
      </form>
    </div>
  );
  const brand = (
    <Link href={home} className="flex items-center gap-2">
      <PoveonMark size={28} />
      <span className="font-display text-lg font-bold">{appName}</span>
      {badge && <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">{badge}</span>}
    </Link>
  );

  return (
    <>
      {/* Phone top bar */}
      <header className={`sticky top-0 z-30 h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur md:hidden ${topBar && !bare ? "flex" : "hidden"}`}>
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="side-drawer"
          className="flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-ground active:scale-95 active:bg-line">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </header>

      {/* Phone bottom tabs: a floating light bar; the page you're on is a small dark pill */}
      {tabs && !bare && (
        <nav aria-label="Main" className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 rounded-full border border-line bg-surface/95 p-1.5 shadow-[var(--shadow-md)] backdrop-blur md:hidden">
          <ul className="flex h-[52px] gap-1">
            {tabs.map(([href, label, icon], i) => {
              const on = isActive(href);
              const item = (
                <li key={href} className={on ? "flex-[1.6]" : "flex-1"}>
                  <Link href={href} onClick={tap(href)} aria-current={on ? "page" : undefined} aria-label={on ? undefined : label} title={label}
                    className={`flex h-full items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${on ? "bg-ink text-white" : "text-muted active:bg-ground"}`}>
                    <LinkIcon name={icon} size={20} strokeWidth={2.1} />{on && label}
                  </Link>
                </li>
              );
              if (!center || i !== Math.floor(tabs.length / 2)) return item;
              return [
                <li key={center.href} className="relative w-[76px] shrink-0">
                  <Link href={center.href} onClick={tap(center.href)} aria-label={center.label} title={center.label}
                    className="absolute -top-[30px] left-1/2 flex h-[72px] w-[72px] -translate-x-1/2 items-center justify-center rounded-full border-4 border-surface bg-[linear-gradient(160deg,#2FA88A,#16705C)] shadow-[0_10px_24px_-6px_rgba(22,112,92,0.7)] transition active:scale-95">
                    <span className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[linear-gradient(160deg,#f3f7fb,#d3e7df)]"><Pove size={42} doctor /></span>
                  </Link>
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[10.5px] font-bold whitespace-nowrap text-brand">Dr Pove</span>
                </li>,
                item,
              ];
            })}
            {menuTab && (
              <li className="flex-1">
                <button type="button" onClick={() => setOpen(true)} aria-controls="side-drawer" aria-expanded={open} aria-label="Menu"
                  className="flex h-full w-full items-center justify-center rounded-full text-muted transition-colors active:bg-ground">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
                </button>
              </li>
            )}
          </ul>
        </nav>
      )}

      {/* Phone drawer */}
      <div className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-ink/40 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <aside id="side-drawer" role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 left-0 flex w-[82%] max-w-[300px] flex-col gap-6 bg-surface p-4 shadow-[var(--shadow-lg)] transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between">
            {brand}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-ground active:scale-95 active:bg-line"><Icon name="close" size={18} strokeWidth={2} /></button>
          </div>
          <div className="flex-1 overflow-y-auto">{menu}</div>
          {footer}
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col gap-6 border-r border-line bg-surface p-4 md:flex">
        <div className="px-1 pt-1">{brand}</div>
        <div className="flex-1 overflow-y-auto">{menu}</div>
        {footer}
      </aside>
    </>
  );
}
