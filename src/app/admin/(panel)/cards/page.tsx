export const dynamic = "force-dynamic";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { DailyCard } from "@/components/daily-card";
import { LIBRARY } from "@/lib/cards/library";
import { loadOverrides, withOverride } from "@/lib/cards/overrides";
import { FLAG_WHY, KIND_LABEL, TOPIC_LABEL, type Kind, type Topic } from "@/lib/cards/types";
import { saveCardOverride } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1 } from "../../ui";

const TOPICS = Object.keys(TOPIC_LABEL) as Topic[];
const KINDS = Object.keys(KIND_LABEL) as Kind[];

/** Every daily card: see it as people do, change its wording, hide it, or put the default back. */
export default async function CardsAdmin({ searchParams }: PageProps<"/admin/cards">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const topic = TOPICS.includes(sp.topic as Topic) ? (sp.topic as Topic) : null;
  const kind = KINDS.includes(sp.kind as Kind) ? (sp.kind as Kind) : null;
  const only = sp.only === "edited" || sp.only === "hidden" ? sp.only : null;
  const overrides = await loadOverrides();

  const all = LIBRARY.map((c) => ({ c, o: overrides.get(c.id) }));
  const shown = all.filter(({ c, o }) => {
    if (topic && c.topic !== topic) return false;
    if (kind && c.kind !== kind) return false;
    if (only === "hidden" && !o?.hidden) return false;
    if (only === "edited" && !(o && (o.title || o.body || o.why))) return false;
    if (q) {
      const e = withOverride(c, o);
      if (!`${c.id} ${e.title} ${e.body} ${e.why}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
  // With no filter, show one topic at a time so the page stays quick.
  const list = !q && !topic && !kind && !only ? shown.filter(({ c }) => c.topic === "move") : shown;
  const edited = all.filter(({ o }) => o && (o.title || o.body || o.why)).length;
  const hidden = all.filter(({ o }) => o?.hidden).length;
  const link = (p: Record<string, string | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: q || null, topic, kind, only, ...p })) if (v) u.set(k, v);
    return `/admin/cards${u.size ? `?${u}` : ""}`;
  };
  const chip = (active: boolean) => `rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${active ? "bg-ink text-white" : "border border-line bg-surface hover:bg-ground"}`;

  return (
    <>
      <H1 sub={<>The {LIBRARY.length} cards people get each morning, chosen from their check. Change the wording if you need to; an empty box puts the default back. Hidden cards are never shown. Edited: {edited} · Hidden: {hidden}.</>}>Daily cards</H1>

      <form className="mb-3 flex gap-2" action="/admin/cards">
        <input name="q" defaultValue={q} placeholder="Search words or a card id, e.g. bp-3" className={aInput} />
        <button className={aBtn}>Search</button>
      </form>
      <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ topic: null })} className={chip(!topic)}>All topics</Link>
        {TOPICS.map((t) => <Link key={t} href={link({ topic: t })} className={chip(topic === t)}>{TOPIC_LABEL[t]} ({LIBRARY.filter((c) => c.topic === t).length})</Link>)}
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ kind: null, only: null })} className={chip(!kind && !only)}>Any kind</Link>
        {KINDS.map((k) => <Link key={k} href={link({ kind: k })} className={chip(kind === k)}>{KIND_LABEL[k]}</Link>)}
        <Link href={link({ only: "edited" })} className={chip(only === "edited")}>Edited</Link>
        <Link href={link({ only: "hidden" })} className={chip(only === "hidden")}>Hidden</Link>
      </div>
      {list !== shown && <p className="mb-4 text-sm text-muted">Showing Moving. Pick a topic or search to see others.</p>}
      {!list.length && <p className="text-muted">No cards match.</p>}

      <div className="flex flex-col gap-4">
        {list.map(({ c, o }) => {
          const e = withOverride(c, o);
          const who = c.need.length ? c.need.map((f) => FLAG_WHY[f].replace(/\.$/, "")).join(" · ") : "Everyone";
          return (
            <Card key={c.id} className={o?.hidden ? "opacity-60" : ""}>
              <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
                <DailyCard card={{ ...e, reason: null }} showReason={false} className="text-[14px]" />
                <form action={saveCardOverride} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={c.id} />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <code className="rounded bg-ground px-1.5 py-0.5 font-semibold">{c.id}</code>
                    <Badge>{KIND_LABEL[c.kind]}</Badge><Badge>{TOPIC_LABEL[c.topic]}</Badge>
                    {o && (o.title || o.body || o.why) && <Badge tone="warn">Edited</Badge>}
                    {o?.hidden && <Badge tone="warn">Hidden</Badge>}
                  </div>
                  <p className="text-[13px] text-muted">
                    <strong>Shown to:</strong> {c.forAll ? "everyone, and first to people where: " : "only people where: "}{who}
                    {c.sex ? ` · ${c.sex === "female" ? "women" : "men"} only` : ""}{c.minAge ? ` · age ${c.minAge}+` : ""}
                  </p>
                  <label className="text-sm font-medium">Title <span className="text-subtle">(max 80)</span>
                    <input name="title" maxLength={80} defaultValue={e.title} className={aInput} />
                  </label>
                  <label className="text-sm font-medium">How to do it <span className="text-subtle">(max 400)</span>
                    <textarea name="body" maxLength={400} rows={2} defaultValue={e.body} className={`${aInput} py-2`} />
                  </label>
                  <label className="text-sm font-medium">Why it works <span className="text-subtle">(max 400; shared publicly, so never about anyone&apos;s results)</span>
                    <textarea name="why" maxLength={400} rows={2} defaultValue={e.why} className={`${aInput} py-2`} />
                  </label>
                  {o && (o.title || o.body || o.why) && (
                    <details className="text-[13px] text-muted">
                      <summary className="cursor-pointer font-semibold">Default text</summary>
                      <p className="mt-1"><strong>{c.title}</strong></p><p>{c.body}</p><p className="italic">{c.why}</p>
                    </details>
                  )}
                  <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="hidden" defaultChecked={!!o?.hidden} /> Hide this card</label>
                  <div className="flex gap-2">
                    <SubmitButton className={aBtn}>Save</SubmitButton>
                    {o && <SubmitButton name="reset" value="1" className={aBtnQuiet}>Reset to default</SubmitButton>}
                  </div>
                </form>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
