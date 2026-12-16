export const dynamic = "force-dynamic";
import Link from "next/link";
import { SubmitButton } from "@/components/buttons";
import { Icon } from "@/components/icons";
import {
  buckets, firstPayments, growth, inRange, isSource, lagosWhen, mins, naira, PRESETS, poveUsage, previousRange, REFUNDABLE, resolveRange,
  SERIES, SERIES_COLORS, SOURCE_LABEL, SOURCES, seriesIndex, stepFor, summarise, toLagosLocal, usageBuckets, type Payment, type Source,
} from "@/lib/revenue";
import { loadPayments, loadPoveUsage } from "@/lib/revenue-server";
import { TrendChart } from "../../charts";
import { DropMenu } from "../../menu";
import { type IconName } from "@/components/icons";
import { aBtn, aBtnQuiet, aInput, Avatar, Badge, Card, Donut, H1, StatTile, type Tone } from "../../ui";
import { deletePayment, recordPayment, setRefund } from "./actions";
import { RevenueChart } from "./revenue-chart";

const VIA: Record<string, string> = { paystack: "Paystack (website)", transfer: "Bank transfer", cash: "Cash", pos: "POS", other: "Other" };
const STEP_WORD = { hour: "hour", day: "day", week: "week", month: "month" } as const;
const SHOW = 50;

/**
 * Admin → Revenue. Every payment ever received, online and on WhatsApp, filtered by date and time
 * (Lagos), with growth against the period before, a chart, a breakdown and a CSV download.
 */
export default async function RevenuePage({ searchParams }: PageProps<"/admin/revenue">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 100) : "");
  const preset = one("range") || "30d";
  const source = isSource(one("source")) ? (one("source") as Source) : null;
  const q = one("q").trim().toLowerCase();

  // Free starter minutes have ended; ones given before then were 5 minutes each.
  const [{ payments: everything, needsSql }, poveData] = await Promise.all([loadPayments(), loadPoveUsage(5)]);
  // Server component: rendered fresh for each request, so reading the clock here is fine.
  // eslint-disable-next-line react-hooks/purity
  const now = new Date(Date.now());
  const oldest = everything.at(-1) ? new Date(everything.at(-1)!.paidAt) : null;
  const range = resolveRange(preset, now, { from: one("from"), to: one("to") }, oldest);
  const prev = previousRange(range);

  const scoped = source ? everything.filter((p) => p.source === source) : everything;
  const first = firstPayments(everything); // "new customer" means new to Poveon, whatever they bought
  const cur = scoped.filter((p) => inRange(p, range));
  const before = prev ? scoped.filter((p) => inRange(p, prev)) : null;
  const s = summarise(cur, range, first);
  const b = before && prev ? summarise(before, prev, first) : null;
  const allTime = summarise(scoped);

  const step = stepFor(range);
  const raw = buckets(cur, range, step);
  const chart = raw.map((x) => ({ label: x.label, long: x.long, values: x.values, counts: x.counts }));
  // Dr. Pove: money in and minutes out, for the same period.
  const pove = poveUsage(poveData, everything, range);
  const poveBefore = prev ? poveUsage(poveData, everything, prev) : null;
  const usedLine = usageBuckets(poveData.calls, raw).map((v, i) => ({ label: raw[i].label, long: raw[i].long, value: v }));
  const freeSeconds = pove.giftSeconds + pove.trialSeconds;

  const match = (p: Payment) => !q || [p.name, p.email, p.phone, p.memberCode, p.reference, p.description].some((v) => v?.toLowerCase().includes(q));
  const listed = cur.filter(match);

  // Keep the filters on every link and form.
  const keep = new URLSearchParams();
  keep.set("range", range.preset);
  if (range.preset === "custom") { keep.set("from", one("from")); keep.set("to", one("to")); }
  if (source) keep.set("source", source);
  if (q) keep.set("q", q);
  const ret = keep.toString();
  const withParams = (over: Record<string, string | null>) => {
    const u = new URLSearchParams(keep);
    for (const [k, v] of Object.entries(over)) { if (v === null) u.delete(k); else u.set(k, v); }
    if (u.get("range") !== "custom") { u.delete("from"); u.delete("to"); }
    return `/admin/revenue?${u.toString()}`;
  };

  const fmtSpan = (r: { from: Date; to: Date }) => `${lagosWhen(r.from.toISOString())} to ${lagosWhen(new Date(r.to.getTime() - 60_000).toISOString())}`;
  const customFrom = range.preset === "custom" ? one("from") : toLagosLocal(range.from);
  const customTo = range.preset === "custom" ? one("to") : toLagosLocal(now);

  return (
    <>
      <span id="top" />
      <H1 sub="Every payment, counted once: Dr. Pove minutes, health checks, plans and consults paid on the website, and payments your team records from WhatsApp. Also how many Dr. Pove minutes were used. Times are Lagos time." action={<><a href={`/admin/revenue/csv?${ret}`} className={aBtnQuiet}><Icon name="download" size={16} strokeWidth={2.2} />CSV</a><a href={`/admin/revenue?${ret}&add=1#record`} className={aBtn}><Icon name="plus" size={16} strokeWidth={2.6} />Record payment</a></>}>Revenue</H1>

      {needsSql && <p className="mb-4 rounded-lg bg-check-bg px-4 py-2 text-sm font-medium text-check-text">Run SQL 18 in Supabase to record WhatsApp payments and refunds. Website payments are already shown below.</p>}
      {sp.saved && <p className="mb-4 rounded-lg bg-good-bg px-4 py-2 text-sm font-medium text-good-text">Payment recorded.</p>}
      {sp.refunded && <p className="mb-4 rounded-lg bg-good-bg px-4 py-2 text-sm font-medium text-good-text">{sp.refunded === "undone" ? "Refund removed. The payment counts again." : "Marked as refunded. It no longer counts in the totals."}</p>}
      {sp.deleted && <p className="mb-4 rounded-lg bg-good-bg px-4 py-2 text-sm font-medium text-good-text">Payment deleted.</p>}
      {typeof sp.error === "string" && <p className="mb-4 rounded-lg bg-act-bg px-4 py-2 text-sm font-medium text-act-text">{sp.error}</p>}

      {/* Filters: two menus, and your own dates when you need them. */}
      <div className="mb-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <DropMenu label="Period" active={range.preset} items={[
          ...PRESETS.map((p) => ({ key: p.key, label: p.label, href: withParams({ range: p.key }) })),
          ...(range.preset === "custom" ? [{ key: "custom", label: "Custom dates", href: `/admin/revenue?${ret}` }] : []),
        ]} />
        <DropMenu label="What for" active={source ?? "all"} items={[
          { key: "all", label: "Everything", href: withParams({ source: null }) },
          ...SOURCES.map((x) => ({ key: x.key, label: x.label, href: withParams({ source: x.key }) })),
        ]} />
        <details className="group sm:relative">
          <summary className={`${aBtnQuiet} flex cursor-pointer list-none items-center justify-center gap-1.5 whitespace-nowrap`}><Icon name="calendar" size={16} strokeWidth={2.2} />Custom dates</summary>
          <form className="mt-2 grid gap-2 rounded-xl border border-line bg-surface p-3 shadow-[var(--shadow-lg)] sm:absolute sm:right-0 sm:z-30 sm:w-[340px]">
            <input type="hidden" name="range" value="custom" />
            {q && <input type="hidden" name="q" value={q} />}
            {source && <input type="hidden" name="source" value={source} />}
            <label className="text-xs font-semibold text-muted">From
              <input type="datetime-local" name="from" defaultValue={customFrom} className={`${aInput} mt-1`} required />
            </label>
            <label className="text-xs font-semibold text-muted">To
              <input type="datetime-local" name="to" defaultValue={customTo} className={`${aInput} mt-1`} required />
            </label>
            <SubmitButton className={`${aBtn} whitespace-nowrap`}>Apply dates</SubmitButton>
          </form>
        </details>
      </div>
      {source && <p className="mb-2 text-sm">Showing <b>{SOURCE_LABEL[source]}</b> only. <Link href={withParams({ source: null })} className="font-semibold text-primary hover:underline">Show everything</Link></p>}

      <p className="mb-3 text-sm text-muted">
        <b className="text-ink">{range.label}</b>: {fmtSpan(range)}{prev && <> · compared with {fmtSpan(prev)}</>}
      </p>

      {/* The headline numbers. */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <Stat icon="coin" tone="green" label="Revenue" value={naira(s.netKobo)} change={growth(s.netKobo, b?.netKobo)} before={b ? naira(b.netKobo) : null}
          sub={s.refundKobo ? `${naira(s.grossKobo)} received, ${naira(s.refundKobo)} refunded` : "After refunds"} />
        <Stat icon="chart" tone="blue" label="Payments" value={s.payments.toLocaleString("en-NG")} change={growth(s.payments, b?.payments)} before={b ? b.payments.toLocaleString("en-NG") : null}
          sub={`Average ${naira(s.averageKobo)}`} />
        <Stat icon="user" tone="violet" label="Customers" value={s.customers.toLocaleString("en-NG")} change={growth(s.customers, b?.customers)} before={b ? b.customers.toLocaleString("en-NG") : null}
          sub={`${s.newCustomers.toLocaleString("en-NG")} paying for the first time`} />
        <Stat icon="phone" tone="amber" label="Dr. Pove minutes sold" value={mins(pove.boughtSeconds)} change={growth(s.bySource.dr_pove.netKobo, b?.bySource.dr_pove.netKobo)}
          before={b ? naira(b.bySource.dr_pove.netKobo) : null} sub={`${naira(s.bySource.dr_pove.netKobo)} from ${s.bySource.dr_pove.payments.toLocaleString("en-NG")} payments`} />
      </div>

      <Card className="mb-5">
        <h2 className="text-lg font-semibold">Revenue by {STEP_WORD[step]}</h2>
        <p className="mb-3 text-sm text-muted">After refunds. Hover over or tap a bar for the details. Switch to &ldquo;Number of payments&rdquo; to see health checks next to bigger payments.</p>
        <RevenueChart buckets={chart} series={SERIES.map(({ key, label }) => ({ key, label }))} stepWord={STEP_WORD[step]} />
      </Card>

      <Card className="mb-5">
        <h2 className="mb-3 text-lg font-semibold">What it was for</h2>
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
        <Donut center={naira(s.netKobo)} sub={range.label} parts={SERIES.map((x, i) => ({ label: x.label, value: x.sources.reduce((n, k) => n + s.bySource[k].netKobo, 0), color: SERIES_COLORS[i] }))} />
        <div className="min-w-0 flex-1 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-subtle"><tr><th className="py-1.5 font-medium">What for</th><th className="hidden text-right font-medium sm:table-cell">Payments</th><th className="text-right font-medium">Revenue</th><th className="pl-2 text-right font-medium">Share</th><th className="hidden pl-3 text-right font-medium sm:table-cell">vs before</th></tr></thead>
            <tbody>
              {SOURCES.filter((x) => (!source || x.key === source) && (s.bySource[x.key].payments || b?.bySource[x.key].payments)).map((x) => {
                const c = s.bySource[x.key], g = growth(c.netKobo, b?.bySource[x.key].netKobo);
                return (
                  <tr key={x.key} className="border-t border-line">
                    <td className="py-2"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-middle" style={{ background: SERIES_COLORS[seriesIndex(x.key)] }} aria-hidden="true" /><Link href={withParams({ source: x.key })} className="font-semibold hover:underline">{x.label}</Link> <span className="hidden text-xs text-subtle sm:inline">{x.online ? "website" : "WhatsApp"}</span></td>
                    <td className="hidden text-right tabular sm:table-cell">{c.payments.toLocaleString("en-NG")}</td>
                    <td className="text-right font-semibold tabular">{naira(c.netKobo)}</td>
                    <td className="pl-2 text-right tabular">{s.netKobo ? `${Math.round((c.netKobo / s.netKobo) * 100)}%` : "–"}</td>
                    <td className="hidden pl-3 text-right sm:table-cell"><Change value={g} /></td>
                  </tr>
                );
              })}
              {s.payments === 0 && !b?.payments && <tr><td colSpan={5} className="py-3 text-muted">No payments in this period.</td></tr>}
            </tbody>
          </table>
        </div>
        </div>
        <p className="mt-3 text-xs text-subtle">All time{source ? ` (${SOURCE_LABEL[source]})` : ""}: <b className="text-ink">{naira(allTime.netKobo)}</b> from {allTime.payments.toLocaleString("en-NG")} payments by {allTime.customers.toLocaleString("en-NG")} customers{oldest ? `, since ${lagosWhen(oldest.toISOString()).split(",")[0]}` : ""}.</p>
      </Card>

      {/* Dr. Pove: what was paid for, given free and used, in the same period. */}
      <Card className="mb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Dr. Pove minutes</h2>
          <Link href="/admin/dr-pove" className="text-sm font-semibold text-primary hover:underline">Price and gifts</Link>
        </div>
        <p className="mb-4 text-sm text-muted">Money for minutes is counted once, in the totals above. Here: how many minutes came in and how many were used.</p>
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Mini label="Minutes used" value={mins(pove.usedSeconds)} sub={`${pove.calls.toLocaleString("en-NG")} calls`} change={poveBefore ? growth(pove.usedSeconds, poveBefore.usedSeconds) : null} />
          <Mini label="Minutes sold" value={mins(pove.boughtSeconds)} sub={`${pove.buyers.toLocaleString("en-NG")} people paid`} change={poveBefore ? growth(pove.boughtSeconds, poveBefore.boughtSeconds) : null} />
          <Mini label="Minutes given free" value={mins(freeSeconds)} sub={pove.trials ? `${pove.trials.toLocaleString("en-NG")} starter, ${pove.gifts.toLocaleString("en-NG")} gifts` : `${pove.gifts.toLocaleString("en-NG")} gifts from the team`} change={null} />
          <Mini label="Minutes not used yet" value={mins(pove.heldSeconds)} sub="Held by patients today" change={null} />
        </div>
        <h3 className="mb-2 text-sm font-semibold">Minutes used by {STEP_WORD[step]}</h3>
        <TrendChart name="Dr. Pove minutes used" points={usedLine} unit="minutes" color={SERIES_COLORS[0]} />
        {!poveData.ready && <p className="mt-2 text-xs text-subtle">Minutes not used yet need SQL 38.</p>}
      </Card>

      {/* Record a WhatsApp payment, in two short steps. */}
      <details id="record" className="mb-5 rounded-2xl border border-line/60 bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.04)]" open={(!!sp.error && !sp.refunded) || sp.add === "1"}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span>
            <span className="block text-lg font-semibold">Record a WhatsApp payment</span>
            <span className="block text-sm text-muted">For the Biological Age Check, lab tests, medicines or anything paid outside the website.</span>
          </span>
          <span className={`${aBtn} inline-flex shrink-0 items-center whitespace-nowrap`}>Add payment</span>
        </summary>
        <form action={recordPayment} className="flex flex-col gap-5 border-t border-line p-4">
          <input type="hidden" name="return" value={ret} />
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">1. The payment</legend>
            <label className="text-sm font-semibold">What for
              <select name="kind" className={`${aInput} mt-1`} defaultValue="bio_age" required>
                {SOURCES.filter((x) => x.key !== "consult" && x.key !== "dr_pove").map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Amount (₦)
              <input name="amount" inputMode="numeric" placeholder="125000" className={`${aInput} mt-1`} required />
            </label>
            <label className="text-sm font-semibold">When it was paid
              <input type="datetime-local" name="paid_at" defaultValue={toLagosLocal(now)} className={`${aInput} mt-1`} required />
            </label>
            <label className="text-sm font-semibold">How they paid
              <select name="paid_via" className={`${aInput} mt-1`} defaultValue="transfer">
                {Object.entries(VIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold sm:col-span-2">Details <span className="font-normal text-muted">(optional)</span>
              <input name="description" placeholder="Like: Lipid profile and HbA1c" className={`${aInput} mt-1`} />
            </label>
          </fieldset>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">2. Who paid</legend>
            <label className="text-sm font-semibold sm:col-span-2">Member ID, email or name
              <input name="who" placeholder="PV-… (from their WhatsApp message)" className={`${aInput} mt-1`} required aria-describedby="who-help" />
              <span id="who-help" className="mt-1 block text-xs font-normal text-muted">With a member ID or email, the payment is linked to their account.</span>
            </label>
            <label className="text-sm font-semibold">Phone <span className="font-normal text-muted">(optional)</span>
              <input name="phone" inputMode="tel" className={`${aInput} mt-1`} />
            </label>
            <label className="text-sm font-semibold">Transfer reference <span className="font-normal text-muted">(optional)</span>
              <input name="reference" className={`${aInput} mt-1`} />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">Note for the team <span className="font-normal text-muted">(optional)</span>
              <input name="note" className={`${aInput} mt-1`} />
            </label>
          </fieldset>
          <SubmitButton className={`${aBtn} self-start whitespace-nowrap`}>Save payment</SubmitButton>
        </form>
      </details>

      {/* Every payment in the period, as a table. */}
      <Card className="!p-0">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <h2 className="text-[17px] font-semibold">Payments <span className="text-sm font-normal text-muted">({listed.length.toLocaleString("en-NG")}{q ? " matching" : ""})</span></h2>
        <div className="flex gap-2">
          <form className="flex gap-2" role="search">
            {[...keep.entries()].filter(([k]) => k !== "q").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <input name="q" defaultValue={q} placeholder="Name, email, ID or reference" className={aInput} aria-label="Search payments" />
            <SubmitButton className={aBtnQuiet}>Find</SubmitButton>
          </form>
        </div>
      </div>
      <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_90px_110px] gap-3 border-y border-line bg-surface-2/60 px-5 py-2.5 text-xs font-medium text-muted md:grid">
        <span>Customer</span><span>What for</span><span>Paid</span><span>Status</span><span className="text-right">Amount</span>
      </div>
      {listed.length === 0 ? <p className="border-t border-line px-5 py-6 text-sm text-muted">No payments{q ? ` matching "${q}"` : ""} in this period.</p> : (
        <ul className="divide-y divide-line border-t border-line md:border-t-0">
          {listed.slice(0, SHOW).map((p) => (
            <li key={`${p.table}-${p.id}`}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition hover:bg-surface-2/60 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_90px_110px] md:px-5">
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={p.name || p.email || "?"} size={34} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{p.name || p.email || p.memberCode || p.phone || "Unknown"}</span>
                      <span className="block truncate text-xs text-muted md:hidden">{SOURCE_LABEL[p.source]} · {lagosWhen(p.paidAt)}</span>
                      <span className="hidden truncate text-xs text-muted md:block">{p.email || p.phone || p.memberCode || ""}</span>
                    </span>
                  </span>
                  <span className="hidden min-w-0 truncate text-sm md:block"><span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: SERIES_COLORS[seriesIndex(p.source)] }} aria-hidden="true" />{SOURCE_LABEL[p.source]}</span>
                  <span className="hidden text-sm text-muted md:block">{lagosWhen(p.paidAt)}</span>
                  <span className="hidden md:block">{p.refundedAt ? <Badge tone="bad">Refunded</Badge> : <Badge tone="good">Paid</Badge>}</span>
                  <span className={`text-right text-sm font-semibold tabular ${p.refundedAt ? "text-muted line-through" : ""}`}>{naira(p.amountKobo)}</span>
                </summary>
                <div className="border-t border-line bg-surface-2/40 px-4 py-3 text-sm md:px-5">
                  <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[140px_1fr]">
                    {p.description && <><dt className="text-muted">Details</dt><dd>{p.description}</dd></>}
                    {p.minutes ? <><dt className="text-muted">Minutes</dt><dd>{p.minutes} min, ₦{Math.round(p.amountKobo / 100 / p.minutes).toLocaleString("en-NG")} a minute</dd></> : null}
                    {p.email && <><dt className="text-muted">Email</dt><dd>{p.email}</dd></>}
                    {p.phone && <><dt className="text-muted">Phone</dt><dd>{p.phone}</dd></>}
                    {p.memberCode && <><dt className="text-muted">Member ID</dt><dd><Link href={`/admin/bio-age?code=${encodeURIComponent(p.memberCode)}`} className="font-mono font-semibold text-primary hover:underline">{p.memberCode}</Link></dd></>}
                    <dt className="text-muted">Paid via</dt><dd>{VIA[p.via] ?? p.via}</dd>
                    {p.reference && <><dt className="text-muted">Reference</dt><dd className="font-mono text-xs">{p.reference}</dd></>}
                    {p.status && p.status !== "paid" && p.status !== "completed" && <><dt className="text-muted">Booking</dt><dd className="capitalize">{p.status.replace("_", " ")} after paying</dd></>}
                    {p.enteredBy && <><dt className="text-muted">Entered by</dt><dd>{p.enteredBy}</dd></>}
                    {p.refundedAt && <><dt className="text-muted">Refunded</dt><dd>{lagosWhen(p.refundedAt)}{p.refundNote ? ` · ${p.refundNote}` : ""}</dd></>}
                  </dl>
                  {!REFUNDABLE.includes(p.table) && <p className="mt-3 text-xs text-subtle">Bought Dr. Pove minutes are not refundable (see the terms). To make up for a problem, give free minutes on the Dr. Pove page.</p>}
                  {REFUNDABLE.includes(p.table) && <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <form action={setRefund} className="flex flex-1 flex-col gap-2 sm:flex-row">
                      <input type="hidden" name="return" value={ret} />
                      <input type="hidden" name="table" value={p.table} />
                      <input type="hidden" name="id" value={p.id} />
                      {p.refundedAt ? (
                        <><input type="hidden" name="undo" value="1" /><SubmitButton className={`${aBtnQuiet} whitespace-nowrap`}>Undo refund</SubmitButton></>
                      ) : (
                        <>
                          <input name="refund_note" placeholder="Why it was refunded (optional)" className={aInput} aria-label="Refund note" />
                          <SubmitButton className={`${aBtnQuiet} shrink-0 whitespace-nowrap`}>Mark as refunded</SubmitButton>
                        </>
                      )}
                    </form>
                    {p.table === "offline_payments" && (
                      <form action={deletePayment} className="flex gap-2">
                        <input type="hidden" name="return" value={ret} />
                        <input type="hidden" name="id" value={p.id} />
                        <input name="confirm" placeholder="Type delete" className={`${aInput} w-32`} aria-label="Type delete to confirm" autoComplete="off" />
                        <SubmitButton className="min-h-[40px] shrink-0 rounded-lg bg-act-text px-4 text-sm font-semibold whitespace-nowrap text-white hover:opacity-90">Delete</SubmitButton>
                      </form>
                    )}
                  </div>}
                  {REFUNDABLE.includes(p.table) && p.table !== "offline_payments" && !p.refundedAt && <p className="mt-2 text-xs text-subtle">Marking it refunded only updates these totals. Send the money back in Paystack first.</p>}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      </Card>
      {listed.length > SHOW && <p className="mt-3 text-sm text-muted">Showing the newest {SHOW}. Download the CSV for all {listed.length.toLocaleString("en-NG")}, or narrow the dates.</p>}
      <p className="mt-6 text-xs text-subtle">Website payments come from Paystack and can&apos;t be changed here, only marked as refunded. Customers are counted once each, by email, member ID or phone.</p>
    </>
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-subtle">–</span>;
  const up = value > 0, flat = value === 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${flat ? "bg-ground text-muted" : up ? "bg-good-bg text-good-text" : "bg-act-bg text-act-text"}`}>
      <span aria-hidden="true">{flat ? "→" : up ? "↑" : "↓"}</span>{flat ? "No change" : `${up ? "Up" : "Down"} ${Math.abs(value)}%`}
    </span>
  );
}

function Stat({ label, value, sub, change, before, icon, tone }: { label: string; value: string; sub?: string; change: number | null; before: string | null; icon: IconName; tone: Tone }) {
  return (
    <StatTile icon={icon} tone={tone} title={label} value={value} note={sub}>
      <p className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3 text-xs text-subtle">
        {before === null ? "Nothing to compare with" : <><Change value={change} /> {change === null ? `was ${before}` : `from ${before}`}</>}
      </p>
    </StatTile>
  );
}


function Mini({ label, value, sub, change }: { label: string; value: string; sub: string; change: number | null }) {
  return (
    <div className="min-w-0 rounded-xl bg-ground p-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="font-display text-xl font-semibold tabular sm:text-2xl">{value}</p>
      <p className="text-xs text-subtle">{sub}</p>
      {change !== null && <p className="mt-1"><Change value={change} /></p>}
    </div>
  );
}
