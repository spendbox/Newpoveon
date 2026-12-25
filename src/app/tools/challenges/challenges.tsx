"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Card } from "@/components/tools/ui";
import { teamChat } from "@/components/tools/ui";
import { usePerson } from "@/lib/tools/person-context";
import { callName } from "@/lib/tools/people";
import { useToolState } from "@/lib/tools/store";
import { GROUPS, searchChallenges, type Challenge } from "@/lib/challenges";

/** What to show before anything is typed: the most searched problems first. */
const POPULAR = ["blood-pressure-wont-come-down", "type-2-diabetes", "expensive-medication", "erection-problems", "stress-and-anxiety", "cant-sleep", "asthma", "sickle-cell"];

export function Challenges({ list }: { list: Challenge[] }) {
  const bySlug = (s: string) => list.find((c) => c.slug === s) ?? null;
  const ctx = usePerson();
  const person = ctx?.person;
  const self = !person || person.id === "me";
  const name = person ? callName(person) : "you";
  const [saved, setSaved, ready] = useToolState<{ ids: string[] }>("challenges", { ids: [] });
  const [text, setText] = useState("");
  const mine = useMemo(() => saved.ids.map((s) => list.find((c) => c.slug === s)).filter((c): c is Challenge => !!c), [saved.ids, list]);
  const has = (slug: string) => saved.ids.includes(slug);
  const toggle = (slug: string) => setSaved({ ids: has(slug) ? saved.ids.filter((s) => s !== slug) : [...saved.ids, slug] });

  // A card page's "Add to my list" button lands here with ?add=slug.
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    const add = url.searchParams.get("add");
    if (!add) return;
    url.searchParams.delete("add");
    window.history.replaceState(window.history.state, "", url);
    if (bySlug(add) && !saved.ids.includes(add)) setSaved({ ids: [...saved.ids, add] });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when the saved list has loaded
  }, [ready]);

  const typed = text.trim().length >= 2;
  const found = typed ? searchChallenges(text, list) : [];
  const shown = typed ? found.slice(0, 8) : POPULAR.map(bySlug).filter((c): c is Challenge => !!c);

  if (!ready) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-[24.5px] leading-tight font-bold md:text-[28.5px]">{self ? "What health challenges are you dealing with?" : `What is ${name} dealing with?`}</h2>
        <p className="mt-2 text-[15px] leading-6 text-muted">Search or tap. Add as many as you like. Each one gets a plain-language plan, and you can change your list any time. It&apos;s free.</p>
      </div>

      <div>
        <div className="relative">
          <Icon name="glass" size={20} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-subtle" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. high BP, sugar, belle pain, expensive drugs" aria-label="Search health challenges" autoComplete="off"
            className="min-h-[54px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface pr-4 pl-12 text-[15px] outline-none focus:border-primary" />
        </div>
        <p className="mt-3 mb-2 text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">{typed ? (shown.length ? "Tap to add" : "") : "Popular, tap to add"}</p>
        {typed && !shown.length ? (
          <div className="rounded-[var(--radius-lg)] bg-surface-2 p-4 text-[14px] text-muted">
            We don&apos;t have a card for that yet. <a href={teamChat(`I couldn't find "${text.trim()}" on Poveon's health challenges list. Please add it.`)} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">Tell us what you were looking for</a> and we&apos;ll add it.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">{shown.map((c) => <AddChip key={c.slug} c={c} on={has(c.slug)} onToggle={() => toggle(c.slug)} />)}</div>
        )}
      </div>

      <section aria-label="Your list">
        <h2 className="text-[18.5px] font-bold">{self ? "Your list" : `${name}'s list`}{mine.length > 0 && <span className="ml-2 text-[14px] font-semibold text-subtle">{mine.length}</span>}</h2>
        {mine.length === 0 ? (
          <p className="mt-3 rounded-[var(--radius-lg)] border border-dashed border-line-strong p-5 text-[14px] text-muted">Nothing added yet. Search above, or browse everything below.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2.5">
            {mine.map((c) => {
              const g = GROUPS.find((x) => x.id === c.group)!;
              return (
                <li key={c.slug} className="flex items-stretch gap-2">
                  <Link href={`/tools/challenges/${c.slug}`} className="flex min-h-[64px] min-w-0 flex-1 items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3 transition hover:border-line-strong">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: g.tint, color: g.ink }}><Icon name="clipboard" size={18} strokeWidth={2.2} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] leading-snug font-semibold">{c.title}</span><span className="block text-[12.5px] text-muted">See your plan</span></span>
                    <Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-primary" />
                  </Link>
                  <button type="button" onClick={() => toggle(c.slug)} aria-label={`Remove ${c.title}`} className="flex w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-line bg-surface text-subtle hover:text-ink"><Icon name="close" size={16} strokeWidth={2.4} /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="Browse everything">
        <h2 className="text-[18.5px] font-bold">Browse everything</h2>
        <div className="mt-3 flex flex-col gap-2">
          {GROUPS.map((g) => {
            const inGroup = list.filter((c) => c.group === g.id);
            if (!inGroup.length) return null;
            return (
              <details key={g.id} className="group rounded-[var(--radius-lg)] border border-line bg-surface p-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">
                  <span>{g.title} <span className="text-[12.5px] font-medium text-subtle">{inGroup.length}</span></span>
                  <Icon name="arrowRight" size={16} strokeWidth={2} className="transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-3 flex flex-wrap gap-2">{inGroup.map((c) => <AddChip key={c.slug} c={c} on={has(c.slug)} onToggle={() => toggle(c.slug)} />)}</div>
              </details>
            );
          })}
        </div>
      </section>

      <Card tone="soft">
        <p className="text-[14px] leading-6 text-muted">The plans are guidance, not a diagnosis, and they never tell you to start or stop a medicine. If you feel very unwell, see a doctor. In an emergency call <a href="tel:112" className="font-semibold underline">112</a>.</p>
      </Card>
    </div>
  );
}

function AddChip({ c, on, onToggle }: { c: Challenge; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onToggle}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[22px] border px-4 py-2 text-left text-[14px] leading-snug font-semibold transition active:scale-95 ${on ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink hover:border-ink/40"}`}>
      <Icon name={on ? "check" : "plus"} size={14} strokeWidth={3} className="shrink-0" /><span>{c.title}</span>
    </button>
  );
}
