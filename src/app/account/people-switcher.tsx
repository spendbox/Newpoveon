import Link from "next/link";
import { Icon } from "@/components/icons";
import type { Member } from "@/lib/family/members";
import { ProfileArt } from "@/components/profile-art";

/** Each person keeps the same colour everywhere, picked from their id. */
const COLOURS = ["bg-[#FFD166] text-[#161B22]", "bg-[#8FD3BF] text-[#161B22]", "bg-[#D9452B] text-white", "bg-[#1D2A4D] text-white", "bg-[#7C6CF0] text-white", "bg-[#3FA88A] text-white"];
export function colourFor(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLOURS[h % COLOURS.length];
}
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";

export function Avatar({ id, name, size = 56, me = false, art }: { id: string; name: string; size?: number; me?: boolean; art?: string | null }) {
  if (art) return <ProfileArt id={art} size={size} />;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold ${me ? "bg-[#DFE6F3] text-ink" : colourFor(id)}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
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
  const chip = (href: string, active: boolean, avatar: React.ReactNode, label: string, flag: Person["flag"]) => (
    <li key={href} className="shrink-0">
      <Link href={href} scroll={false} aria-current={active ? "page" : undefined}
        className="group flex w-[60px] flex-col items-center gap-1 text-center">
        <span className={`relative rounded-full p-[3px] transition ${active ? "ring-2 ring-ink" : "ring-2 ring-surface group-hover:ring-line-strong"}`}>
          {avatar}
          {flag && <span className={`absolute -right-1 -bottom-1 h-[18px] w-[18px] rounded-full border-2 border-ground ${flag === "act" ? "bg-[#D9452B]" : "bg-[#FFC23D]"}`} aria-label={flag === "act" ? "Needs attention" : flag === "renew" ? "Month ended" : "Not started"} />}
        </span>
        <span className={`w-full truncate text-[12px] leading-tight ${active ? "font-semibold text-ink" : "text-muted"}`}>{label}</span>
      </Link>
    </li>
  );
  return (
    <nav aria-label="Whose dashboard" className="-mx-4 mb-5 md:-mx-2">
      <ul className="flex gap-2 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] md:px-2">
        {chip("/account", !selected, <Avatar id="me" name="Me" me size={42} />, "Me", null)}
        {people.map(({ member: m, flag }) => chip(`/account?p=${m.id}`, selected === m.id, <Avatar id={m.id} name={m.name} size={42} />, m.name, flag))}
        <li className="shrink-0">
          <Link href={people.length ? "/account/family?add=1" : "/account/family"} className="flex w-[60px] flex-col items-center gap-1 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-line-strong text-muted hover:border-ink/40" aria-hidden="true"><Icon name="plus" size={20} strokeWidth={2} /></span>
            <span className="text-[12px] leading-tight text-muted">Add</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
