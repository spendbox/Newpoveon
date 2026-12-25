"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { PoveonMark } from "@/components/poveon-mark";

export type AdminLink = { href: string; label: string; icon: IconName };
export type AdminGroup = { title: string; items: AdminLink[] };

const THEME_KEY = "admin.theme";

/** Light or dark, remembered on this device. The admin layout sets it before the page shows. */
function ThemeToggle() {
  const [dark, setDark] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read what the page already uses
  useEffect(() => setDark(document.documentElement.dataset.adminTheme === "dark"), []);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.adminTheme = next ? "dark" : "light";
    try { localStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch {}
  };
  return (
    <button type="button" onClick={flip} aria-label={dark ? "Use light mode" : "Use dark mode"} title={dark ? "Light mode" : "Dark mode"} className={roundBtn}>
      <Icon name={dark ? "sun" : "moon"} size={18} strokeWidth={2.4} />
    </button>
  );
}

const roundBtn = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:bg-surface-2 active:scale-95";

/** Closes a pop-up when you tap elsewhere or press Escape. */
function useDismiss(open: boolean, close: () => void) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open, close]);
  return box;
}

/**
 * The admin frame: a top bar with the main pages as pills, "More" for the rest, a light/dark
 * switch and your account. Phones and small screens get a hamburger that opens every page.
 */
export function AdminShell({ email, appName, main, groups, children }: { email: string; appName: string; main: AdminLink[]; groups: AdminGroup[]; children: ReactNode }) {
  const path = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);
  const [me, setMe] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close menus after moving to another page
  useEffect(() => { setDrawer(false); setMore(false); setMe(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", esc); };
  }, [drawer]);
  const moreBox = useDismiss(more, () => setMore(false));
  const meBox = useDismiss(me, () => setMe(false));

  const on = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const extra = groups.flatMap((g) => g.items).filter((i) => !main.some((m) => m.href === i.href));
  const moreOn = extra.some((i) => on(i.href));
  const initial = email.slice(0, 1).toUpperCase();

  const brand = (
    <Link href="/admin" className="flex shrink-0 items-center gap-2">
      <PoveonMark size={28} />
      <span className="font-display text-[15.5px] font-bold">{appName}</span>
      <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">Admin</span>
    </Link>
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-[var(--admin-bg)]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-3 sm:px-5 lg:px-8">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer} aria-controls="admin-drawer" className={`${roundBtn} lg:hidden`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h16" /></svg>
          </button>
          <div className="hidden lg:block">{brand}</div>
          <div className="lg:hidden">{brand}</div>

          <nav aria-label="Main" className="mx-auto hidden items-center gap-1 lg:flex">
            {main.map((i) => (
              <Link key={i.href} href={i.href} aria-current={on(i.href) ? "page" : undefined}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${on(i.href) ? "bg-surface text-ink shadow-[var(--shadow-sm)] ring-1 ring-line" : "text-muted hover:text-ink"}`}>{i.label}</Link>
            ))}
            {extra.length > 0 && (
              <div ref={moreBox} className="relative">
                <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more}
                  className={`flex items-center gap-1 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${moreOn ? "bg-surface text-ink shadow-[var(--shadow-sm)] ring-1 ring-line" : "text-muted hover:text-ink"}`}>
                  {moreOn ? extra.find((i) => on(i.href))!.label : "More"}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className={more ? "rotate-180" : ""}><path d="M6 9l6 6 6-6" /></svg>
                </button>
                {more && (
                  <ul className="absolute left-1/2 z-40 mt-2 w-64 -translate-x-1/2 rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
                    {extra.map((i) => (
                      <li key={i.href}>
                        <Link href={i.href} className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-semibold ${on(i.href) ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"}`}>
                          <Icon name={i.icon} size={17} strokeWidth={2.2} />{i.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <ThemeToggle />
            <Link href="/?site=1" className={`${roundBtn} hidden sm:flex`} aria-label="Open the website" title="Open the website"><Icon name="home" size={18} strokeWidth={2.3} /></Link>
            <div ref={meBox} className="relative">
              <button type="button" onClick={() => setMe((m) => !m)} aria-expanded={me} aria-label="Your account" className="flex items-center gap-2.5 rounded-xl transition active:scale-95">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(150deg,#2FA88A,#136F58)] text-sm font-bold text-white">{initial}</span>
                <span className="hidden min-w-0 text-left xl:block">
                  <span className="block max-w-[160px] truncate text-sm font-semibold">{email.split("@")[0]}</span>
                  <span className="block text-xs text-muted">Admin</span>
                </span>
              </button>
              {me && (
                <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
                  <p className="truncate px-3 pt-2 pb-1 text-xs text-muted">{email}</p>
                  <form action="/admin/logout" method="post">
                    <button className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-act-text hover:bg-surface-2">
                      <Icon name="arrowLeft" size={17} strokeWidth={2.2} />Log out
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Drawer with every page (phones and small screens). */}
      <div className={`fixed inset-0 z-50 lg:hidden ${drawer ? "" : "pointer-events-none"}`} aria-hidden={!drawer}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${drawer ? "opacity-100" : "opacity-0"}`} onClick={() => setDrawer(false)} />
        <aside id="admin-drawer" role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 left-0 flex w-[84%] max-w-[320px] flex-col gap-5 bg-surface p-4 shadow-[var(--shadow-lg)] transition-transform duration-200 ${drawer ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between">
            {brand}
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className={roundBtn}><Icon name="close" size={16} strokeWidth={2.4} /></button>
          </div>
          <nav aria-label="Menu" className="flex-1 overflow-y-auto">
            {groups.map((g) => (
              <div key={g.title || "main"} className="mb-4">
                {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">{g.title}</p>}
                <ul className="flex flex-col gap-0.5">
                  {g.items.map((i) => (
                    <li key={i.href}>
                      <Link href={i.href} aria-current={on(i.href) ? "page" : undefined}
                        className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition ${on(i.href) ? "bg-accent text-white" : "text-ink/85 hover:bg-surface-2"}`}>
                        <Icon name={i.icon} size={18} strokeWidth={2.2} />{i.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-line pt-3">
            <p className="truncate px-3 text-xs text-subtle">{email}</p>
            <form action="/admin/logout" method="post" className="mt-1">
              <button className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-act-text hover:bg-surface-2"><Icon name="arrowLeft" size={18} strokeWidth={2.2} />Log out</button>
            </form>
          </div>
        </aside>
      </div>

      <main className="mx-auto w-full max-w-[1280px] min-w-0 px-3 py-5 sm:px-5 lg:px-8 lg:py-7">{children}</main>
    </>
  );
}
