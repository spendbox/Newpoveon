export const dynamic = "force-dynamic";
import Link from "next/link";
import { site } from "@/config/site";
import { SubmitButton } from "@/components/buttons";
import { consultsOn } from "@/lib/help";
import { emailConfigured } from "@/lib/email";
import { aiConfigured, voiceConfigured } from "@/lib/pove-call/server";
import { testEmailAction } from "../actions";
import { Icon, type IconName } from "@/components/icons";
import { formatWhen } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/server";
import { paystackConfigured, paystackTestMode } from "@/lib/paystack";
import { buckets, inRange, naira, resolveRange, SERIES_COLORS, summarise, usageBuckets } from "@/lib/revenue";
import { loadPayments, loadPoveUsage } from "@/lib/revenue-server";
import { TrendChart } from "../charts";
import { ImpactTiles } from "../impact-card";
import { ArrowLink, Avatar, aBtn, aInput, Badge, Card, CardHead, H1, StatTile } from "../ui";

async function count(table: string, filter?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  let q = supabaseAdmin().from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: c } = await q;
  return c ?? 0;
}

/** The admin home: today at a glance. Counts and contact details only; no health answers. */
export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  // Server component: rendered fresh for each request, so reading the clock here is fine.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const since30 = new Date(now - 30 * 864e5).toISOString();
  const since7 = new Date(now - 7 * 864e5).toISOString();
  const nowIso = new Date(now).toISOString();
  const sb = supabaseAdmin();
  const [users, users7, completed, completed30, , paid, upcomingN, unpaid, newReqs, placeholders, upcoming, recentUsers, recentReqs] = await Promise.all([
    count("profiles"),
    count("profiles", (q) => q.gte("created_at", since7)),
    count("events", (q) => q.eq("type", "completed")),
    count("events", (q) => q.eq("type", "completed").gte("created_at", since30)),
    count("screenings"),
    count("bookings", (q) => q.in("status", ["paid", "completed"])),
    count("bookings", (q) => q.eq("status", "paid").gte("slot_starts_at", nowIso)),
    count("bookings", (q) => q.eq("status", "pending_payment")),
    count("service_requests", (q) => q.eq("status", "new")),
    count("emergency_contacts", (q) => q.eq("is_placeholder", true).eq("active", true)),
    sb.from("bookings").select("id, name, phone, slot_starts_at, consult_type_name, needs_reschedule").eq("status", "paid").or(`slot_starts_at.gte."${nowIso}",slot_starts_at.is.null`).order("slot_starts_at", { ascending: true, nullsFirst: true }).limit(6).then((r) => r.data ?? []),
    sb.from("profiles").select("id, email, full_name, created_at").order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? []),
    sb.from("service_requests").select("id, kind, name, created_at").eq("status", "new").order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? []),
    count("plans", (q) => q.eq("status", "active")).catch(() => 0),
  ]);
  const [calls, calls7, family] = await Promise.all([
    count("dr_pove_calls", (q) => q.neq("status", "pending")).catch(() => 0),
    count("dr_pove_calls", (q) => q.neq("status", "pending").gte("created_at", since7)).catch(() => 0),
    count("family_members").catch(() => 0),
  ]);
  const urgent7 = await count("dr_pove_calls", (q) => q.eq("urgent", true).gte("created_at", since7)).catch(() => 0);
  // Last 30 days, day by day, for the charts.
  const month = resolveRange("30d", new Date(now));
  const days = buckets([], month, "day");
  const perDay = (isos: string[]) => {
    const out = days.map(() => 0);
    for (const iso of isos) { const t = new Date(iso).getTime(); const i = days.findIndex((d) => t >= d.start.getTime() && t < d.end.getTime()); if (i >= 0) out[i]++; }
    return out;
  };
  const line = (values: number[]) => values.map((value, i) => ({ label: days[i].label, long: days[i].long, value }));
  const sinceMonth = month.from.toISOString();
  const [{ payments }, poveData, joins, checks] = await Promise.all([
    loadPayments().catch(() => ({ payments: [] })),
    loadPoveUsage(0).catch(() => null),
    sb.from("profiles").select("created_at").gte("created_at", sinceMonth).limit(20000).then((r) => (r.data ?? []).map((x) => x.created_at as string)),
    sb.from("events").select("created_at").eq("type", "completed").gte("created_at", sinceMonth).limit(20000).then((r) => (r.data ?? []).map((x) => x.created_at as string)),
  ]);
  const monthPay = payments.filter((p) => inRange(p, month));
  const money = summarise(monthPay);
  const moneyLine = buckets(monthPay, month, "day").map((d) => ({ label: d.label, long: d.long, value: d.values.reduce((a, v) => a + v, 0) }));
  const usedLine = poveData ? line(usageBuckets(poveData.calls, days)) : [];
  const usedTotal = usedLine.reduce((n, p) => n + p.value, 0);
  const joinLine = line(perDay(joins));
  const checkLine = line(perDay(checks));

  const switches: [string, boolean, string][] = [
    ["Emails (login codes, results)", emailConfigured(), "Add RESEND_API_KEY in Vercel"],
    ["Dr. Pove's brain", aiConfigured(), "Add ANTHROPIC_API_KEY in Vercel"],
    ["Dr. Pove's voice", voiceConfigured(), "Add ELEVENLABS_API_KEY in Vercel"],
    ["Payments for Dr. Pove calls", paystackConfigured(), "Add PAYSTACK_SECRET_KEY in Vercel"],
  ];
  const fmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
  const KIND: Record<string, string> = { home_test: "Lab test", medication: "Medication", family_care: "Family care" };

  const off = switches.filter(([, on]) => !on);
  const attention: { icon: IconName; n: number; label: string; href: string }[] = [
    { icon: "box", n: newReqs, label: "New requests", href: "/admin/requests" },
    { icon: "alert", n: urgent7, label: "Emergencies flagged this week", href: "/admin/dr-pove" },
    { icon: "phone", n: placeholders, label: "Contacts need a number", href: "/admin/contacts" },
    { icon: "gauge", n: off.length, label: "Services not switched on", href: "#setup" },
  ];
  const first = attention.find((x) => x.n > 0);
  // What needs you: the one bold card on the page (at the top on phones, on the right on computers).
  const attentionCard = (
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(150deg,#2FB08C_0%,#16705C_55%,#0E4F40_100%)] p-5 text-white shadow-[0_18px_40px_-18px_rgb(19_111_88/0.7)]">
            <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
            <div className="relative mb-4 flex items-center justify-between">
              <h2 className="text-[17px] font-semibold">Needs attention</h2>
              <span className="rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold">{attention.reduce((n, x) => n + x.n, 0)} items</span>
            </div>
            <ul className="relative grid grid-cols-2 gap-x-3 gap-y-4">
              {attention.map((x) => (
                <li key={x.label}>
                  <Link href={x.href} className="flex items-start gap-2.5 rounded-xl transition hover:opacity-90">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20"><Icon name={x.icon} size={17} strokeWidth={2.3} /></span>
                    <span className="min-w-0"><span className="block font-display text-lg leading-tight font-semibold tabular">{x.n}</span><span className="block text-xs leading-snug text-white/75">{x.label}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="relative mt-4 flex items-start gap-2 rounded-xl bg-white/12 px-3 py-2.5 text-[13px] leading-snug ring-1 ring-white/15">
              <Icon name="info" size={16} strokeWidth={2.3} className="mt-0.5 shrink-0" />
              {first ? <span>Start with <b>{first.label.toLowerCase()}</b> ({first.n}).</span> : <span>All clear. Nothing needs you right now.</span>}
            </p>
          </div>
  );

  return (
    <>
      <H1 sub="Today at a glance. No health answers are shown here." action={<Link href="/admin/revenue?add=1#record" className={aBtn}><Icon name="plus" size={16} strokeWidth={2.6} />Record payment</Link>}>Overview</H1>
      <div className="mb-5 flex flex-col gap-2 empty:hidden">
        {paystackTestMode() && <p className="rounded-xl bg-check-bg px-4 py-2.5 text-sm font-medium text-check-text">Paystack is in TEST mode: no real money is being taken.</p>}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="xl:hidden">{attentionCard}</div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon="user" tone="green" title="Users" value={users.toLocaleString("en-NG")} note={`${users7} new this week`} href="/admin/users" />
            <StatTile icon="clipboard" tone="violet" title="Checks finished" value={completed.toLocaleString("en-NG")} note={`${completed30} in the last 30 days`} href="/admin/visitors" />
            {consultsOn
              ? <StatTile icon="stethoscope" tone="red" title="Upcoming consults" value={upcomingN} note={`${paid} paid · ${unpaid} unpaid`} href="/admin/bookings" />
              : <StatTile icon="phone" tone="blue" title="Dr. Pove calls" value={calls.toLocaleString("en-NG")} note={`${calls7} this week · ${family} family added`} href="/admin/dr-pove" />}
            <StatTile icon="box" tone="amber" title="New requests" value={newReqs} note="Lab tests, medicines, family care" href="/admin/requests" />
          </div>

          <ImpactTiles />

          <Card>
            <CardHead title="Revenue" sub={`Last 30 days · ${money.payments.toLocaleString("en-NG")} payments`} href="/admin/revenue" />
            <p className="-mt-2 mb-3 font-display text-[30px] font-semibold tabular">{naira(money.netKobo)}</p>
            <TrendChart name="Revenue" points={moneyLine} unit="money" color="#1F9A78" height={220} />
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <ChartCard title="Dr. Pove minutes used" value={`${Math.round(usedTotal).toLocaleString("en-NG")} min`} href="/admin/revenue?source=dr_pove">
              <TrendChart name="Dr. Pove minutes used" points={usedLine} unit="minutes" color={SERIES_COLORS[0]} height={150} />
            </ChartCard>
            <ChartCard title="New users" value={joins.length.toLocaleString("en-NG")} href="/admin/users">
              <TrendChart name="New users" points={joinLine} unit="count" color="#3D7FE0" height={150} />
            </ChartCard>
            <ChartCard title="Checks finished" value={checks.length.toLocaleString("en-NG")} href="/admin/visitors">
              <TrendChart name="Health checks finished" points={checkLine} unit="count" color="#E5793F" height={150} />
            </ChartCard>
          </div>

          {consultsOn && (
            <Card>
              <CardHead title="Next consults" href="/admin/bookings" />
              {upcoming.length === 0 ? <p className="text-sm text-muted">No paid consults coming up.</p> : (
                <ul className="divide-y divide-line">
                  {upcoming.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3"><Avatar name={b.name ?? "?"} /><div className="min-w-0"><p className="truncate font-semibold">{b.name}</p><p className="truncate text-sm text-muted">{b.consult_type_name ?? "Consult"}</p></div></div>
                      <div className="shrink-0 text-right text-sm">
                        <p className="font-medium">{b.slot_starts_at ? formatWhen(b.slot_starts_at) : "Call to agree a time"}</p>
                        {b.needs_reschedule ? <p className="text-xs font-semibold text-act-text">Needs a new time</p> : <a href={`tel:${b.phone}`} className="text-xs font-semibold text-accent">Call {b.phone}</a>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <div className="hidden xl:block">{attentionCard}</div>

          <Card>
            <CardHead title="Newest users" href="/admin/users" />
            {recentUsers.length === 0 ? <p className="text-sm text-muted">No one has registered yet.</p> : (
              <ul className="flex flex-col gap-3">
                {recentUsers.map((u) => (
                  <li key={u.id} className="flex items-center gap-3">
                    <Avatar name={u.full_name || u.email} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{u.full_name || u.email.split("@")[0]}</span><span className="block truncate text-xs text-muted">{u.email}</span></span>
                    <span className="shrink-0 rounded-lg bg-surface-2 px-2 py-1 text-xs font-medium text-muted">{fmt.format(new Date(u.created_at))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHead title="New requests" href="/admin/requests" />
            {recentReqs.length === 0 ? <p className="text-sm text-muted">All caught up.</p> : (
              <ul className="flex flex-col gap-3">
                {recentReqs.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 text-sm">
                    <Avatar name={r.name} size={32} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
                    <Badge tone="warn">{KIND[r.kind] ?? r.kind}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <span id="setup" />
            <CardHead title="Is everything switched on?" />
            <ul className="flex flex-col gap-2.5">
              {switches.map(([label, on, fix]) => (
                <li key={label} className="flex items-start gap-3 text-sm">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${on ? "bg-good-bg text-good-text" : "bg-act-bg text-act-text"}`}><Icon name={on ? "check" : "alert"} size={15} strokeWidth={2.6} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{label}</span>
                    {!on && <span className="block text-xs font-semibold break-words text-act-text">{fix}</span>}
                  </span>
                  {on && <Badge tone="good">On</Badge>}
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="text-sm font-semibold">Test that emails arrive</h3>
              <p className="mb-3 text-xs text-muted">If someone says no login code came, send a test here and read what it says.</p>
              {typeof sp.mail === "string" && <p className="mb-3 rounded-xl bg-surface-2 px-3 py-2 text-sm font-semibold">{sp.mail}</p>}
              <form action={testEmailAction} className="flex gap-2"><input name="to" type="email" required placeholder="Email to test" className={aInput} /><SubmitButton className={aBtn}>Send</SubmitButton></form>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}

function ChartCard({ title, value, href, children }: { title: string; value: string; href: string; children: React.ReactNode }) {
  return (
    <Card className="min-w-0">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular">{value}</p>
          <p className="text-xs text-muted">Last 30 days</p>
        </div>
        <ArrowLink href={href} />
      </div>
      {children}
    </Card>
  );
}
