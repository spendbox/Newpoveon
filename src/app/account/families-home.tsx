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
      <Link href={href} scroll={false} aria-current={active ? "page" : undefined} className="group flex w-[62px] flex-col items-center gap-1 text-center">
        <span className={`relative rounded-full p-[3px] transition ${active ? "ring-2 ring-ink" : "ring-2 ring-surface group-hover:ring-line-strong"} ${hidden ? "opacity-50" : ""}`}>
          <Avatar id={id} name={name} size={42} art={art} />
          {flag && <span className={`absolute -right-1 -bottom-1 h-[18px] w-[18px] rounded-full border-2 border-ground ${FLAG[flag]}`} aria-label={flag === "act" ? "Needs attention" : "Worth a look"} />}
        </span>
        <span className={`w-full truncate text-[12px] leading-tight ${active ? "font-semibold text-ink" : "text-muted"}`}>{name.split(" ")[0]}</span>
      </Link>
    </li>
  );
}

/**
 * The top of the dashboard: you, then each family as its own group (its icon, its name, and the
 * people in it), then anyone you look after who isn't in a family yet. Tap a person to switch the
 * dashboard to them (people you look after) or to open the family (people who joined).
 */
export function FamilySwitcher({ families, loose, selected, flags, meArt }: { families: HomeFamily[]; loose: Loose[]; selected: string | null; flags: Record<string, Flag>; meArt?: string | null }) {
  return (
    <nav aria-label="Whose dashboard" className="mb-5 flex flex-col gap-3">
      <ul className="flex items-start gap-2">
        <li className="shrink-0">
          <Link href="/account" scroll={false} aria-current={!selected ? "page" : undefined} className="group flex w-[62px] flex-col items-center gap-1 text-center">
            <span className={`rounded-full p-[3px] ${!selected ? "ring-2 ring-ink" : "ring-2 ring-surface"}`}><Avatar id="me" name="Me" me size={42} art={meArt} /></span>
            <span className={`text-[12px] ${!selected ? "font-semibold text-ink" : "text-muted"}`}>Me</span>
          </Link>
        </li>
      </ul>

      {families.map((f) => {
        const others = f.people.filter((p) => !p.you);
        return (
          <section key={f.id} aria-label={f.name} className="rounded-[24px] border border-white bg-surface/80 p-3 shadow-[var(--shadow-sm)]">
            <Link href={`/account/families/${f.id}`} className="flex min-h-[44px] items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name={f.icon} size={21} strokeWidth={2} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] leading-tight font-semibold">{f.name}</span>
                <span className="block text-[12.5px] text-muted">{f.people.length} {f.people.length === 1 ? "person" : "people"}</span>
              </span>
              <Icon name="arrowRight" size={16} strokeWidth={2} />
            </Link>
            <ul className="mt-2 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
              {others.map((p) => (
                <Chip key={p.key} href={p.href ?? `/account/families/${f.id}`} active={!!p.href && selected === p.key} id={p.key} name={p.name} flag={p.href ? flags[p.key] ?? null : worst(p)} hidden={p.hidden} art={p.avatar} />
              ))}
              <li className="shrink-0">
                <Link href={`/account/family?add=1&family=${f.id}`} className="flex w-[62px] flex-col items-center gap-1 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-line-strong text-muted" aria-hidden="true"><Icon name="plus" size={20} strokeWidth={2} /></span>
                  <span className="text-[12px] text-muted">Add</span>
                </Link>
              </li>
            </ul>
          </section>
        );
      })}

      {loose.length > 0 && (
        <section aria-label="Not in a family yet" className="rounded-[24px] border border-dashed border-line-strong p-3">
          <Link href="/account/families" className="flex min-h-[40px] items-center gap-3 text-[14px] font-semibold text-muted">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-muted"><Icon name="user" size={18} strokeWidth={2} /></span>
            <span className="min-w-0 flex-1">Not in a family yet</span>
            <span className="text-[12.5px] font-semibold text-primary">Put in a family</span>
          </Link>
          <ul className="mt-1 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
            {loose.map(({ member: m, flag }) => <Chip key={m.id} href={`/account?p=${m.id}`} active={selected === m.id} id={m.id} name={m.name} flag={flag} />)}
          </ul>
        </section>
      )}

      {families.length === 0 && loose.length === 0 && (
        <Link href="/account/families" className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-dashed border-line-strong text-[15px] font-semibold text-muted"><Icon name="family" size={18} strokeWidth={2} /> Create your family</Link>
      )}
    </nav>
  );
}
