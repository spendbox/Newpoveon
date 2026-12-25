import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PersonView } from "@/lib/families/summary";
import type { FamilyIcon } from "@/lib/families/util";
import type { Member } from "@/lib/family/members";
import { Avatar } from "./people-switcher";

export interface HomeFamily { id: string; name: string; icon: FamilyIcon; people: PersonView[] }
type Flag = "act" | "start" | "renew" | null;
export type Loose = { member: Member; flag: Flag };

const FLAG = { act: "bg-[#D9452B]", start: "bg-[#FFC23D]", renew: "bg-[#FFC23D]" } as const;
const worst = (p: PersonView): Flag => (p.areas.some((a) => a.status === "act") ? "act" : p.areas.some((a) => a.status === "check") ? "renew" : null);

function Chip({ href, active, id, name, flag, hidden, art }: { href: string; active?: boolean; id: string; name: string; flag: Flag; hidden?: boolean; art?: string | null }) {
  return (
    <li className="shrink-0">
      <Link href={href} scroll={false} aria-current={active ? "page" : undefined} className="group flex w-[52px] flex-col items-center gap-0.5 text-center">
        <span className={`relative rounded-full p-[3px] transition ${active ? "ring-2 ring-ink" : "ring-2 ring-surface group-hover:ring-line-strong"} ${hidden ? "opacity-50" : ""}`}>
          <Avatar id={id} name={name} size={36} art={art} />
          {flag && <span className={`absolute -right-1 -bottom-1 h-[14px] w-[14px] rounded-full border-2 border-ground ${FLAG[flag]}`} aria-label={flag === "act" ? "Needs attention" : "Worth a look"} />}
        </span>
        <span className={`w-full truncate text-[11px] leading-tight ${active ? "font-semibold text-ink" : "text-muted"}`}>{name.split(" ")[0]}</span>
      </Link>
    </li>
  );
}

/**
 * The top of the dashboard: you, then each family as its own group (its icon, its name, and the
 * people in it), then anyone you look after who isn't in a family yet. Tap a person to switch the
 * dashboard to them (people you look after) or to open the family (people who joined).
 */
export function FamilySwitcher({ families, loose, selected, flags, meArt, doctors = 0 }: { families: HomeFamily[]; loose: Loose[]; selected: string | null; flags: Record<string, Flag>; meArt?: string | null; doctors?: number }) {
  const group = "flex shrink-0 flex-col gap-1 rounded-[20px] border border-white bg-surface/80 px-2 pt-1.5 pb-1 shadow-[var(--shadow-sm)]";
  const head = "flex items-center gap-1.5 px-1 text-[12px] font-semibold text-muted";
  return (
    <nav aria-label="Whose dashboard" className="-mx-4 mb-4 md:-mx-2">
      <ul className="flex items-start gap-2 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] md:px-2">
        <li className="shrink-0">
          <Link href="/account" scroll={false} aria-current={!selected ? "page" : undefined} className="flex w-[56px] flex-col items-center gap-0.5 pt-2 text-center">
            <span className={`rounded-full p-[3px] ${!selected ? "ring-2 ring-ink" : "ring-2 ring-surface"}`}><Avatar id="me" name="Me" me size={38} art={meArt} /></span>
            <span className={`text-[11.5px] ${!selected ? "font-semibold text-ink" : "text-muted"}`}>Me</span>
          </Link>
        </li>
        {doctors > 0 && (
          <li className="shrink-0">
            <Link href="/account/doctors" className="flex w-[64px] flex-col items-center gap-0.5 pt-2 text-center">
              <span className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name="stethoscope" size={20} strokeWidth={2} /></span>
              <span className="text-[11.5px] text-muted">My doctors</span>
            </Link>
          </li>
        )}
        {families.map((f) => (
          <li key={f.id} className={group}>
            <Link href={`/account/families/${f.id}`} className={head}><Icon name={f.icon} size={14} strokeWidth={2.2} /><span className="max-w-[110px] truncate">{f.name}</span></Link>
            <ul className="flex gap-0.5">
              {f.people.filter((p) => !p.you).map((p) => (
                <Chip key={p.key} href={p.href ?? `/account/families/${f.id}`} active={!!p.href && selected === p.key} id={p.key} name={p.name} flag={p.href ? flags[p.key] ?? null : worst(p)} hidden={p.hidden} art={p.avatar} />
              ))}
              <li className="shrink-0"><Link href={`/account/family?add=1&family=${f.id}`} className="flex w-[48px] flex-col items-center gap-0.5 text-center" aria-label={`Add someone to ${f.name}`}>
                <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-dashed border-line-strong text-muted"><Icon name="plus" size={16} strokeWidth={2} /></span><span className="text-[11px] text-muted">Add</span></Link></li>
            </ul>
          </li>
        ))}
        {loose.length > 0 && (
          <li className={`${group} border-dashed !border-line-strong !bg-transparent`}>
            <Link href="/account/families" className={head}><Icon name="user" size={14} strokeWidth={2.2} /><span>No family yet</span></Link>
            <ul className="flex gap-0.5">{loose.map(({ member: m, flag }) => <Chip key={m.id} href={`/account?p=${m.id}`} active={selected === m.id} id={m.id} name={m.name} flag={flag} />)}</ul>
          </li>
        )}
        {families.length === 0 && loose.length === 0 && (
          <li className="shrink-0 pt-2"><Link href="/account/families" className="flex h-[58px] items-center gap-2 rounded-full border border-dashed border-line-strong px-4 text-[13px] font-semibold text-muted"><Icon name="family" size={18} strokeWidth={2} /> Create your family</Link></li>
        )}
      </ul>
    </nav>
  );
}
