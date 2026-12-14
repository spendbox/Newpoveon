export const dynamic = "force-dynamic";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { CHALLENGES, GROUPS, type GroupId } from "@/lib/challenges";
import { loadReviews, withReview, type ReviewStatus } from "@/lib/challenges/live";
import { approveAllChallenges, saveChallengeReview } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1 } from "../../ui";

const STATUS: { id: ReviewStatus; label: string }[] = [
  { id: "draft", label: "Not reviewed" },
  { id: "changes", label: "Needs changes" },
  { id: "approved", label: "Approved" },
];
const lines = (v?: string[]) => (v ?? []).join("\n");
const rowsFor = (v?: string[]) => Math.min(12, Math.max(3, (v ?? []).reduce((n, l) => n + 1 + Math.floor(l.length / 70), 0)));

/** Every health challenge card: read it as people do, have a doctor approve it, ask for changes, reword it or hide it. */
export default async function ChallengesAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const group = GROUPS.some((g) => g.id === sp.group) ? (sp.group as GroupId) : null;
  const only = sp.only === "draft" || sp.only === "changes" || sp.only === "approved" || sp.only === "hidden" || sp.only === "edited" ? sp.only : null;
  const reviews = await loadReviews();

  const all = CHALLENGES.map((c) => ({ c, r: reviews.get(c.slug) }));
  const statusOf = (r?: { status: ReviewStatus }): ReviewStatus => r?.status ?? "draft";
  const count = (s: ReviewStatus) => all.filter(({ r }) => statusOf(r) === s).length;
  const list = all.filter(({ c, r }) => {
    if (group && c.group !== group) return false;
    if (only === "hidden") return !!r?.hidden;
    if (only === "edited") return !!r && Object.keys(r.edits ?? {}).length > 0;
    if (only && statusOf(r) !== only) return false;
    if (q && !`${c.slug} ${c.title} ${c.words.join(" ")}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const link = (p: Record<string, string | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: q || null, group, only, ...p })) if (v) u.set(k, v);
    return `/admin/challenges${u.size ? `?${u}` : ""}`;
  };
  const chip = (active: boolean) => `rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${active ? "bg-ink text-white" : "border border-line bg-surface hover:bg-ground"}`;

  return (
    <>
      <H1 sub={<>The {CHALLENGES.length} health challenge cards people can add to their list. A doctor reads each one here and approves it, or asks for changes. A card shows &ldquo;Reviewed and approved&rdquo; to the public only once it is approved. You can also reword a card or hide it. Approved: {count("approved")} · Needs changes: {count("changes")} · Not reviewed: {count("draft")}.</>}>Health challenges</H1>

      <form action={approveAllChallenges} className="mb-4 flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 sm:flex-row">
        <input name="reviewer" placeholder="Approved by (name, optional)" className={aInput} />
        <SubmitButton className="min-h-[40px] shrink-0 rounded-lg bg-[#136F58] px-4 text-sm font-semibold text-white flex items-center justify-center">Approve all cards ({all.length - count("approved") - count("changes")} left)</SubmitButton>
      </form>
      <form className="mb-3 flex gap-2" action="/admin/challenges">
        <input name="q" defaultValue={q} placeholder="Search a title or word, e.g. asthma" className={aInput} />
        <button className={aBtn}>Search</button>
      </form>
      <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ only: null })} className={chip(!only)}>All ({all.length})</Link>
        <Link href={link({ only: "draft" })} className={chip(only === "draft")}>Not reviewed ({count("draft")})</Link>
        <Link href={link({ only: "changes" })} className={chip(only === "changes")}>Needs changes ({count("changes")})</Link>
        <Link href={link({ only: "approved" })} className={chip(only === "approved")}>Approved ({count("approved")})</Link>
        <Link href={link({ only: "edited" })} className={chip(only === "edited")}>Reworded</Link>
        <Link href={link({ only: "hidden" })} className={chip(only === "hidden")}>Hidden</Link>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ group: null })} className={chip(!group)}>All areas</Link>
        {GROUPS.map((g) => <Link key={g.id} href={link({ group: g.id })} className={chip(group === g.id)}>{g.title} ({CHALLENGES.filter((c) => c.group === g.id).length})</Link>)}
      </div>
      {!list.length && <p className="text-muted">No cards match.</p>}

      <div className="flex flex-col gap-4">
        {list.map(({ c, r }) => {
          const e = withReview(c, r);
          const st = statusOf(r);
          const g = GROUPS.find((x) => x.id === c.group)!;
          const edited = !!r && Object.keys(r.edits ?? {}).length > 0;
          return (
            <Card key={c.slug} className={r?.hidden ? "opacity-60" : ""}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <code className="rounded bg-ground px-1.5 py-0.5 font-semibold">{c.slug}</code>
                <Badge>{g.title}</Badge>
                <Badge tone={st === "approved" ? "good" : st === "changes" ? "warn" : "neutral"}>{STATUS.find((s) => s.id === st)!.label}</Badge>
                {edited && <Badge tone="warn">Reworded</Badge>}
                {r?.hidden && <Badge tone="warn">Hidden</Badge>}
                {r?.reviewed_at && st === "approved" && <span className="text-[13px] text-muted">{r.reviewer ? `by ${r.reviewer}, ` : ""}{new Date(r.reviewed_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>}
                <Link href={`/tools/challenges/${c.slug}`} target="_blank" className="ml-auto text-sm font-semibold underline">Open the card</Link>
              </div>
              <h2 className="mt-2 text-lg font-bold">{e.title}</h2>
              <p className="text-sm text-muted">{e.intro}</p>
              <p className="mt-1 text-[13px] text-subtle"><strong>Sources:</strong> {c.sources}</p>

              <form action={saveChallengeReview} className="mt-4 flex flex-col gap-3">
                <input type="hidden" name="slug" value={c.slug} />
                <div className="grid gap-3 md:grid-cols-[200px_1fr]">
                  <label className="text-sm font-medium">Review
                    <select name="status" defaultValue={st} className={aInput}>{STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
                  </label>
                  <label className="text-sm font-medium">Reviewer <span className="text-subtle">(name shown on the card once approved, optional)</span>
                    <input name="reviewer" maxLength={80} defaultValue={r?.reviewer ?? ""} placeholder="e.g. Dr A. Okafor" className={aInput} />
                  </label>
                </div>
                <label className="text-sm font-medium">Private notes <span className="text-subtle">(only admins see these, e.g. what needs to change)</span>
                  <textarea name="notes" maxLength={2000} rows={2} defaultValue={r?.notes ?? ""} className={`${aInput} py-2`} />
                </label>

                <details className="rounded-lg border border-line p-3" open={edited}>
                  <summary className="cursor-pointer text-sm font-semibold">Read and reword the card{edited ? " (reworded)" : ""}</summary>
                  <div className="mt-3 flex flex-col gap-3">
                    <label className="text-sm font-medium">Title <input name="title" maxLength={300} defaultValue={e.title} className={aInput} /></label>
                    <label className="text-sm font-medium">Introduction <textarea name="intro" maxLength={300} rows={3} defaultValue={e.intro} className={`${aInput} py-2`} /></label>
                    {([["first", "Do these 3 things first"], ["understand", "What's going on"], ["urgent", "Get help quickly if"], ["save", "Spend less"], ["tell", "Tell your doctor"]] as const).map(([k, label]) => (
                      <label key={k} className="text-sm font-medium">{label} <span className="text-subtle">(one point per line)</span>
                        <textarea name={k} rows={rowsFor(e[k])} defaultValue={lines(e[k])} className={`${aInput} py-2 font-normal`} />
                      </label>
                    ))}
                    <p className="text-[13px] text-muted">Only what you change is saved. The text in the code stays the default, and &ldquo;Reset to default&rdquo; brings it back. After rewording a card, approve it again.</p>
                  </div>
                </details>

                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="hidden" defaultChecked={!!r?.hidden} /> Hide this card from the public</label>
                <div className="flex flex-wrap gap-2">
                  <SubmitButton className={aBtn}>Save</SubmitButton>
                  {st !== "approved" && <SubmitButton name="approve" value="1" className="min-h-[40px] rounded-lg bg-[#136F58] px-4 text-sm font-semibold text-white">Save and approve</SubmitButton>}
                  {r && <SubmitButton name="reset" value="1" className={aBtnQuiet}>Reset to default</SubmitButton>}
                </div>
              </form>
            </Card>
          );
        })}
      </div>
    </>
  );
}
