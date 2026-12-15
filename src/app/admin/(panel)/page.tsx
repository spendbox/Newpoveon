export const dynamic = "force-dynamic";
import Link from "next/link";
import { features, site } from "@/config/site";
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
import { aBtn, aInput, Card, H1 } from "../ui";

async function count(table: string, filter?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  let q = supabaseAdmin().from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: c } = await q;
  return c ?? 0;
}

function Stat({ icon, label, value, sub, href, tint }: { icon: IconName; label: string; value: number; sub?: string; href?: string; tint: string }) {
  const body = (
    <Card className="h-full transition-shadow hover:shadow-[var(--shadow-md)]">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tint}`}><Icon name={icon} size={18} strokeWidth={2} /></span>
      <p className="mt-3 text-sm font-medium text-muted">{label}</p>
      <p className="font-display text-2xl font-semibold tabular sm:text-3xl">{value.toLocaleString("en-NG")}</p>
      {sub && <p className="text-xs font-medium text-subtle">{sub}</p>}
    </Card>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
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
  const [users, users7, completed, completed30, saved, paid, upcomingN, unpaid, newReqs, placeholders, upcoming, recentUsers, recentReqs, planMembers] = await Promise.all([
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
    ["Dr Pove's brain", aiConfigured(), "Add ANTHROPIC_API_KEY in Vercel"],
    ["Dr Pove's voice", voiceConfigured(), "Add ELEVENLABS_API_KEY in Vercel"],
    ["Payments for Dr Pove calls", paystackConfigured(), "Add PAYSTACK_SECRET_KEY in Vercel"],
  ];
  const fmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: site.timeZone });
  const KIND: Record<string, string> = { home_test: "Lab test", medication: "Medication", family_care: "Family care" };

  return (
    <>
      <H1 sub="Today at a glance. No health answers are shown here.">Overview</H1>
      <div className="mb-5 flex flex-col gap-2">
        {features.free && <p className="rounded-lg bg-good-bg px-4 py-2 text-sm font-medium text-good-text">Everything is free right now except Dr Pove calls, which are paid through Paystack.</p>}
        {paystackTestMode() && <p className="rounded-lg bg-check-bg px-4 py-2 text-sm font-medium text-check-text">Paystack is in TEST mode: no real money is being taken.</p>}
        {placeholders > 0 && <p className="rounded-lg bg-check-bg px-4 py-2 text-sm font-medium text-check-text">{placeholders} emergency contact placeholder(s) still need a real number. <Link href="/admin/contacts" className="underline">Fix it</Link></p>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="user" label="Registered users" value={users} sub={features.free ? `${users7} new this week` : `${users7} new this week · ${planMembers} on a plan`} href="/admin/users" tint="bg-primary-soft text-primary" />
        <Stat icon="clipboard" label="Checks completed" value={completed} sub={`${completed30} in the last 30 days · ${saved.toLocaleString("en-NG")} saved`} tint="bg-lavender-soft text-lavender" />
        {consultsOn
          ? <Stat icon="stethoscope" label="Upcoming consults" value={upcomingN} sub={`${paid} paid in total · ${unpaid} unpaid`} href="/admin/bookings" tint="bg-coral-soft text-act-text" />
          : <Stat icon="phone" label="Dr Pove calls" value={calls} sub={`${calls7} this week · ${family} family members added`} href="/admin/dr-pove" tint="bg-coral-soft text-act-text" />}
        <Stat icon="box" label="New requests" value={newReqs} sub="Lab tests, medicines and family care" href="/admin/requests" tint="bg-sun-soft text-check-text" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Revenue" value={naira(money.netKobo)} sub={`${money.payments.toLocaleString("en-NG")} payments · last 30 days`} href="/admin/revenue" link="Open revenue">
          <TrendChart name="Revenue" points={moneyLine} unit="money" color="#16705C" />
        </ChartCard>
        <ChartCard title="Dr Pove minutes used" value={`${Math.round(usedTotal).toLocaleString("en-NG")} min`} sub="Last 30 days" href="/admin/revenue?source=dr_pove" link="Details">
          <TrendChart name="Dr Pove minutes used" points={usedLine} unit="minutes" color={SERIES_COLORS[0]} />
        </ChartCard>
        <ChartCard title="New users" value={joins.length.toLocaleString("en-NG")} sub="Last 30 days" href="/admin/users" link="All users">
          <TrendChart name="New users" points={joinLine} unit="count" color="#257de0" />
        </ChartCard>
        <ChartCard title="Health checks finished" value={checks.length.toLocaleString("en-NG")} sub="Last 30 days" href="/admin/visitors" link="Drop-off">
          <TrendChart name="Health checks finished" points={checkLine} unit="count" color="#f47230" />
        </ChartCard>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
{consultsOn ? (<>
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Next consults</h2>
            <Link href="/admin/bookings" className="text-sm font-semibold text-primary hover:underline">All bookings</Link>
          </div>
          {upcoming.length === 0 ? <p className="mt-3 text-sm text-muted">No paid consults coming up.</p> : (
            <ul className="mt-3 divide-y divide-line">
              {upcoming.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{b.name}</p>
                    <p className="truncate text-sm text-muted">{b.consult_type_name ?? "Consult"}</p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <p className="font-medium">{b.slot_starts_at ? formatWhen(b.slot_starts_at) : "Call to agree a time"}</p>
                    {b.needs_reschedule ? <p className="text-xs font-semibold text-act-text">Needs a new time</p> : <a href={`tel:${b.phone}`} className="text-xs font-semibold text-primary">Call {b.phone}</a>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        </>) : (
        <Card>
          <h2 className="text-lg font-semibold">Is everything switched on?</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {switches.map(([label, on, fix]) => (
              <li key={label} className="flex items-center gap-3 text-sm">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${on ? "bg-good-bg text-good-text" : "bg-act-bg text-act-text"}`}><Icon name={on ? "check" : "alert"} size={15} strokeWidth={2.6} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{label}</span>
                  {!on && <span className="block text-xs font-semibold break-words text-act-text">{fix}</span>}
                </span>
                {on && <span className="shrink-0 text-xs font-semibold text-good-text">On</span>}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-base font-semibold">Test that emails arrive</h3>
            <p className="mb-3 text-sm text-muted">If someone says no login code came, send a test here and read what it says.</p>
            {typeof sp.mail === "string" && <p className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-sm font-semibold">{sp.mail}</p>}
            <form action={testEmailAction} className="flex gap-2"><input name="to" type="email" required placeholder="Email to test" className={aInput} /><SubmitButton className={aBtn}>Send test</SubmitButton></form>
          </div>
        </Card>
        )}

        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Newest users</h2>
              <Link href="/admin/users" className="text-sm font-semibold text-primary hover:underline">All users</Link>
            </div>
            {recentUsers.length === 0 ? <p className="mt-3 text-sm text-muted">No one has registered yet.</p> : (
              <ul className="mt-3 flex flex-col gap-2.5">
                {recentUsers.map((u) => (
                  <li key={u.id} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary uppercase">{(u.full_name || u.email).slice(0, 1)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{u.full_name || u.email}</span>
                    <span className="shrink-0 text-xs text-subtle">{fmt.format(new Date(u.created_at))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">New requests</h2>
              <Link href="/admin/requests" className="text-sm font-semibold text-primary hover:underline">Open</Link>
            </div>
            {recentReqs.length === 0 ? <p className="mt-3 text-sm text-muted">All caught up.</p> : (
              <ul className="mt-3 flex flex-col gap-2">
                {recentReqs.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium">{r.name}</span>
                    <span className="shrink-0 rounded-full bg-ground px-2 py-0.5 text-xs font-semibold text-muted">{KIND[r.kind] ?? r.kind}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

    </>
  );
}

function ChartCard({ title, value, sub, href, link, children }: { title: string; value: string; sub: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <Card className="min-w-0">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{title}</p>
          <p className="font-display text-2xl font-semibold tabular">{value}</p>
          <p className="text-xs text-subtle">{sub}</p>
        </div>
        <Link href={href} className="shrink-0 text-sm font-semibold text-primary hover:underline">{link}</Link>
      </div>
      {children}
    </Card>
  );
}
