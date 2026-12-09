import Link from "next/link";
import { Icon } from "@/components/icons";
import { ageText, RELATION_LABEL, type Member } from "@/lib/family/members";

/** Each person keeps the same colour everywhere, picked from their id. */
const COLOURS = ["bg-[#FFD166] text-[#10221D]", "bg-[#8FD3BF] text-[#10221D]", "bg-[#D9452B] text-white", "bg-[#1D2A4D] text-white", "bg-[#7C6CF0] text-white", "bg-[#3FA88A] text-white"];
export function colourFor(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLOURS[h % COLOURS.length];
}
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";

export function Avatar({ id, name, size = 56, me = false }: { id: string; name: string; size?: number; me?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold ${me ? "bg-[#0E2A24] text-white" : colourFor(id)}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {me ? <Icon name="user" size={size * 0.42} strokeWidth={2.2} /> : initials(name)}
    </span>
  );
}

export type Person = { member: Member; flag: "act" | "start" | "renew" | null };

/**
 * The row of people at the top of the dashboard: you, then everyone you look after. Tapping a
 * person switches the whole dashboard to them. A dot marks someone who needs something.
 */
export function PeopleSwitcher({ people, selected }: { people: Person[]; selected: string | null }) {
  const chip = (href: string, active: boolean, avatar: React.ReactNode, label: string, sub: string, flag: Person["flag"]) => (
    <li key={href} className="shrink-0">
      <Link href={href} scroll={false} aria-current={active ? "page" : undefined}
        className={`group flex w-[84px] flex-col items-center gap-1.5 rounded-[20px] px-1 py-2 text-center transition ${active ? "bg-surface shadow-[var(--shadow-sm)] ring-2 ring-primary" : "hover:bg-surface"}`}>
        <span className="relative">
          {avatar}
          {flag && <span className={`absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-ground ${flag === "act" ? "bg-[#D9452B]" : "bg-[#FFC23D]"}`} aria-label={flag === "act" ? "Needs attention" : flag === "renew" ? "Month ended" : "Not started"} />}
        </span>
        <span className="w-full truncate text-[14px] leading-tight font-semibold">{label}</span>
        <span className="w-full truncate text-[11px] leading-tight text-subtle">{sub}</span>
      </Link>
    </li>
  );
  return (
    <nav aria-label="Whose dashboard" className="-mx-4 mb-6 md:-mx-2">
      <ul className="flex gap-1.5 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] md:px-2">
        {chip("/account", !selected, <Avatar id="me" name="Me" me />, "Me", "My health", null)}
        {people.map(({ member: m, flag }) => chip(`/account?p=${m.id}`, selected === m.id, <Avatar id={m.id} name={m.name} />, m.name,
          // "Mom" called Mom: show their age instead of repeating the name.
          m.name.trim().toLowerCase() === RELATION_LABEL[m.relation].toLowerCase() ? ageText(m.dob) : RELATION_LABEL[m.relation], flag))}
        <li className="shrink-0">
          <Link href={people.length ? "/account/family?add=1" : "/account/family"} className="flex w-[84px] flex-col items-center gap-1.5 rounded-[20px] px-1 py-2 text-center hover:bg-surface">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-line-strong text-muted"><Icon name="family" size={22} strokeWidth={2} /></span>
            <span className="text-[14px] leading-tight font-semibold">Add</span>
            <span className="text-[11px] leading-tight text-subtle">Someone</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
