export const dynamic = "force-dynamic";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { GAMES } from "@/lib/brain/games";
import { allGameSettings, brainStats, bundleSettings, bundleStats, PLAYERS_NEEDED, type GameSettings, type GameStats } from "@/lib/brain/server";
import { saveBrainBundleAction, saveBrainGameAction } from "../../actions";
import { aBtn, aInput, Badge, Card, H1 } from "../../ui";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Brain games: switch each on or off, set the price of its full results, and see plays and money. */
export default async function BrainAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  let settings: GameSettings[] = [];
  let setupErr = "";
  try { settings = await allGameSettings(); } catch (e) { setupErr = (e as Error).message; }
  const [stats, bundle, bSales] = setupErr
    ? [[] as GameStats[], null, { unlocks: 0, revenueNaira: 0 }]
    : await Promise.all([brainStats().catch(() => [] as GameStats[]), bundleSettings().catch(() => null), bundleStats().catch(() => ({ unlocks: 0, revenueNaira: 0 }))]);
  const games = stats.reduce((t, s) => ({ plays: t.plays + s.plays, revenue: t.revenue + s.revenueNaira, unlocks: t.unlocks + s.unlocks }), { plays: 0, revenue: 0, unlocks: 0 });
  const total = { plays: games.plays, revenue: games.revenue + bSales.revenueNaira, unlocks: games.unlocks + bSales.unlocks };
  const sumPrices = settings.filter((s) => GAMES.find((g) => g.slug === s.slug)?.built).reduce((a, s) => a + s.price, 0);
  return (
    <>
      <H1 sub="Free to play, no account needed. Everyone sees their score; the full result (percentile, each round, progress chart) unlocks for the price you set here, and covers every future result of that game. ₦0 makes full results free.">Brain games</H1>
      {setupErr && <p role="alert" className="mb-3 rounded-lg bg-check-bg px-3 py-2 text-sm font-semibold text-check-text">{setupErr}</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {sp.saved === "1" && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">Saved.</p>}

      {!setupErr && (
        <div className="mb-5 grid grid-cols-3 gap-3">
          {[["Plays", total.plays.toLocaleString("en-NG")], ["Unlocks", total.unlocks.toLocaleString("en-NG")], ["Money made", naira(total.revenue)]].map(([k, v]) => (
            <Card key={k}><p className="text-sm text-muted">{k}</p><p className="text-2xl font-bold tabular-nums">{v}</p></Card>
          ))}
        </div>
      )}

      {bundle && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">Bundle: unlock all 5 games</h2>
            {bundle.ready ? <Badge tone={bundle.active ? "good" : "warn"}>{bundle.active ? "On" : "Off"}</Badge> : <Badge tone="warn">Run SQL 49</Badge>}
          </div>
          <p className="mb-3 text-sm text-muted">One payment unlocks full results in every game, for good. It&rsquo;s offered next to each game&rsquo;s own unlock button and on the Brain games page.{sumPrices > 0 && ` The five games cost ${naira(sumPrices)} on their own.`}</p>
          <p className="mb-3 text-sm"><b className="tabular-nums">{bSales.unlocks}</b> sold · <b className="tabular-nums">{naira(bSales.revenueNaira)}</b> made</p>
          <form action={saveBrainBundleAction} className="grid gap-2 sm:max-w-sm">
            <label className="grid gap-1 text-sm"><span className="font-semibold">Bundle price (₦)</span>
              <input name="price" type="number" inputMode="numeric" min={100} max={1000000} step={50} defaultValue={bundle.price} className={aInput} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" value="1" defaultChecked={bundle.active} className="size-4" /> Offer the bundle</label>
            <SubmitButton className={aBtn}>Save bundle</SubmitButton>
          </form>
        </Card>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {GAMES.map((g) => {
          const s = settings.find((x) => x.slug === g.slug) ?? { slug: g.slug, active: true, price: 0 };
          const st = stats.find((x) => x.slug === g.slug);
          return (
            <Card key={g.slug}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">{g.name}</h2>
                {g.built ? <Badge tone={s.active ? "good" : "warn"}>{s.active ? "On" : "Off"}</Badge> : <Badge tone="neutral">Coming soon</Badge>}
                {g.built && <Link href={g.path} target="_blank" className="ml-auto text-sm font-semibold text-accent">Open {g.path}</Link>}
              </div>
              {st && (
                <dl className="mb-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-muted">Plays</dt><dd className="font-semibold tabular-nums">{st.plays} <span className="font-normal text-muted">({st.plays7} this week)</span></dd></div>
                  <div><dt className="text-muted">Players</dt><dd className="font-semibold tabular-nums">{st.players}</dd></div>
                  <div><dt className="text-muted">Average score</dt><dd className="font-semibold tabular-nums">{st.avg ?? "-"}</dd></div>
                  <div><dt className="text-muted">Unlocks</dt><dd className="font-semibold tabular-nums">{st.unlocks}</dd></div>
                  <div className="col-span-2"><dt className="text-muted">Money made</dt><dd className="font-semibold tabular-nums">{naira(st.revenueNaira)}</dd></div>
                </dl>
              )}
              {st && <p className="mb-3 text-[12.5px] text-muted">{st.plays >= PLAYERS_NEEDED ? "Percentiles now compare with real Poveon players." : `Percentiles use published research until ${PLAYERS_NEEDED} plays (${Math.max(0, PLAYERS_NEEDED - st.plays)} to go), then compare with real Poveon players.`}</p>}
              <form action={saveBrainGameAction} className="grid gap-2">
                <input type="hidden" name="slug" value={g.slug} />
                <label className="grid gap-1 text-sm"><span className="font-semibold">Price to unlock full results (₦)</span>
                  <input name="price" type="number" inputMode="numeric" min={0} max={1000000} step={50} defaultValue={s.price} className={aInput} /></label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" value="1" defaultChecked={s.active} className="size-4" /> Game is on (people can play it)</label>
                <SubmitButton className={aBtn}>Save {g.name}</SubmitButton>
              </form>
            </Card>
          );
        })}
      </div>
    </>
  );
}
