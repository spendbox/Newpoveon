"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/doctors", label: "Dashboard", icon: "grid" },
  { href: "/doctors/card", label: "My card", icon: "share" },
  { href: "/doctors/earnings", label: "Earnings", icon: "coin" },
  { href: "/doctors/profile", label: "Profile", icon: "user" },
];

/** The doctors' menu: a row of tabs that scrolls on a phone. */
export function DoctorNav() {
  const path = usePathname();
  return (
    <nav aria-label="Doctors" className="border-b border-line bg-surface">
      <ul className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-3 py-2">
        {ITEMS.map((i) => {
          const on = i.href === "/doctors" ? path === "/doctors" || path.startsWith("/doctors/patients") : path.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link href={i.href} aria-current={on ? "page" : undefined} className={`flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14.5px] font-semibold ${on ? "bg-ink text-white" : "text-muted hover:bg-ground"}`}>
                <Icon name={i.icon} size={17} strokeWidth={2} />{i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
