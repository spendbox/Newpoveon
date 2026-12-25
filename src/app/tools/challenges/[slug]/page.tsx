import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { ToolsHeader } from "@/components/tools/shell";
import { GROUPS } from "@/lib/challenges";
import { liveChallenges, reviewerFor } from "@/lib/challenges/live";
import { toolBySlug } from "@/lib/tools/registry";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await liveChallenges()).find((x) => x.slug === slug);
  return c ? { title: `${c.title}: what to do`, description: c.intro } : {};
}

function Block({ title, tone, icon, children }: { title: string; tone: string; icon: Parameters<typeof Icon>[0]["name"]; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-xl)] p-5" style={{ background: tone }}>
      <h2 className="flex items-center gap-2 text-[17.5px] font-bold"><Icon name={icon} size={20} strokeWidth={2.2} />{title}</h2>
      {children}
    </section>
  );
}
const Bullets = ({ items, icon = "check" }: { items: string[]; icon?: Parameters<typeof Icon>[0]["name"] }) => (
  <ul className="mt-3 flex flex-col gap-3">{items.map((t) => <li key={t} className="flex gap-2.5 text-[15px] leading-6"><Icon name={icon} size={18} strokeWidth={2.4} className="mt-1 shrink-0 opacity-70" />{t}</li>)}</ul>
);

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = await liveChallenges();
  const c = all.find((x) => x.slug === slug);
  if (!c) notFound();
  const reviewer = c.reviewed ? await reviewerFor(slug) : null;
  const g = GROUPS.find((x) => x.id === c.group)!;
  const related = all.filter((x) => x.group === c.group && x.slug !== c.slug).slice(0, 3);
  const tools = (c.tools ?? []).map((s) => toolBySlug(s)).filter((t) => !!t);
  return (
    <div className="flex flex-1 flex-col bg-ground">
      <ToolsHeader />
      <main className="mx-auto w-full max-w-[600px] px-5 pt-6 pb-16 md:pt-10">
        <Link href="/tools/challenges" className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-muted"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />My Health Challenges</Link>
        <div className="mt-2 rounded-[var(--radius-xl)] p-6" style={{ background: g.tint }}>
          <p className="text-[12.5px] font-bold tracking-[0.06em] uppercase" style={{ color: g.ink }}>{g.title}</p>
          <h1 className="mt-2 text-[28.5px] leading-[1.1] font-bold md:text-[34.5px]">{c.title}</h1>
          <p className="mt-3 text-[15.5px] leading-7 text-ink/85">{c.intro}</p>
          <Link href={`/tools/challenges?add=${c.slug}`} className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-ink text-[15px] font-semibold text-white"><Icon name="plus" size={16} strokeWidth={3} />Add to my list</Link>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <Block title="Do these 3 things first" tone="#E3F2EC" icon="check">
            <ol className="mt-3 flex flex-col gap-3">{c.first.map((t, i) => <li key={t} className="flex gap-3 text-[15px] leading-6"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-white">{i + 1}</span>{t}</li>)}</ol>
          </Block>
          <Block title="What's going on" tone="#FFFFFF" icon="info"><Bullets items={c.understand} icon="arrowRight" /></Block>
          <Block title="Get help quickly if" tone="#FDE9E4" icon="alert"><Bullets items={c.urgent} icon="warning" />
            <a href="tel:112" className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-ink text-[14px] font-semibold text-white"><Icon name="phone" size={18} strokeWidth={2.2} />Emergency: call 112</a>
          </Block>
          {c.save && <Block title="Spend less" tone="#FFF0E2" icon="coin"><Bullets items={c.save} /></Block>}
          {tools.length > 0 && (
            <section>
              <h2 className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">Poveon tools that help</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {tools.map((t) => (
                  <li key={t!.slug}><Link href={`/tools/${t!.slug}`} className="flex min-h-[60px] items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-3">
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{t!.name}</span><span className="block truncate text-[12.5px] text-muted">{t!.tagline}</span></span>
                    <Icon name="arrowRight" size={16} strokeWidth={2.4} className="shrink-0 text-primary" />
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
          <Block title="Tell your doctor" tone="#E6F0FB" icon="clipboard"><Bullets items={c.tell} icon="arrowRight" />
            <Link href="/doctor" className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[14px] font-semibold">Talk to the Poveon team<Icon name="arrowRight" size={16} strokeWidth={2.4} /></Link>
          </Block>
          {related.length > 0 && (
            <section>
              <h2 className="text-[12.5px] font-semibold tracking-[0.06em] text-muted uppercase">Related</h2>
              <ul className="mt-3 flex flex-col gap-2">{related.map((r) => <li key={r.slug}><Link href={`/tools/challenges/${r.slug}`} className="flex min-h-[52px] items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-surface px-4 text-[14px] font-semibold">{r.title}<Icon name="arrowRight" size={16} strokeWidth={2.4} className="text-primary" /></Link></li>)}</ul>
            </section>
          )}
        </div>
        <p className="mt-8 text-center text-[12.5px] leading-5 text-subtle">
          Guidance, not a diagnosis. It never replaces your doctor, and you should never start, stop or change a medicine without them. Sources: {c.sources}{c.reviewed ? ` Reviewed and approved${reviewer ? ` by ${reviewer}` : " by the Poveon team"}.` : ""}
        </p>
      </main>
    </div>
  );
}
