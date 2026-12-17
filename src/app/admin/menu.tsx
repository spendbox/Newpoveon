"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons";

export type MenuItem = { key: string; label: string; href: string; count?: number };

/**
 * A filter menu: one button that shows the current choice and opens a short list. Used in place of
 * rows of buttons side by side, so filters take one line on a phone and look tidy on a computer.
 */
export function DropMenu({ label, items, active, className = "" }: { label: string; items: MenuItem[]; active: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const path = usePathname();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close after choosing (the address changes)
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = items.find((i) => i.key === active);

  return (
    <div ref={box} className={`relative ${className}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id} aria-haspopup="true"
        className="flex min-h-[42px] w-full items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-left text-sm font-semibold shadow-[0_1px_2px_rgba(22,27,34,0.04)] transition hover:bg-surface-2">
        <span className="text-muted">{label}:</span>
        <span className="min-w-0 flex-1 truncate">{current ? current.label : "Choose"}{current?.count !== undefined && <span className="ml-1 text-subtle">({current.count})</span>}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul id={id} style={{ ["--mx-origin" as string]: "50% -20px" }} className="mx-pop absolute left-0 z-40 mt-1 max-h-[60vh] w-full min-w-[220px] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
          {items.map((i) => (
            <li key={i.key}>
              <Link href={i.href} onClick={() => setOpen(false)} aria-current={i.key === active ? "page" : undefined}
                className={`flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-sm font-semibold ${i.key === active ? "bg-accent text-white" : "hover:bg-surface-2"}`}>
                <span className="min-w-0 flex-1 truncate">{i.label}</span>
                {i.count !== undefined && <span className={`tabular text-xs ${i.key === active ? "text-white/70" : "text-subtle"}`}>{i.count}</span>}
                {i.key === active && <Icon name="check" size={15} strokeWidth={2.6} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
