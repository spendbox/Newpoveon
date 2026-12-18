export const dynamic = "force-dynamic";
import { SubmitButton } from "@/components/buttons";
import { site } from "@/config/site";
import { listPartners, partnerStats, type Partner, type PartnerStats } from "@/lib/partners";
import { addPartnerAction, partnerActiveAction } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1 } from "../../ui";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const EMPTY: PartnerStats = { scans: 0, people: 0, scans30: 0, payments: 0, naira: 0, calls: 0 };

/** Pharmacies with their own QR code: add one, print its cards, and see the scans, payments and calls it brings. */
export default async function PharmaciesAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  let list: Partner[] = [];
  let setupErr = "";
  try { list = await listPartners(); } catch (e) { setupErr = (e as Error).message; }
  const stats = setupErr ? {} : await partnerStats().catch(() => ({} as Record<string, PartnerStats>));
  const total = list.reduce((t, p) => { const s = stats[p.id] ?? EMPTY; return { scans: t.scans + s.scans, calls: t.calls + s.calls, naira: t.naira + s.naira }; }, { scans: 0, calls: 0, naira: 0 });
  const added = typeof sp.added === "string" ? list.find((p) => p.id === sp.added) : undefined;
  const host = site.siteUrl.replace(/^https?:\/\//, "");
  return (
    <>
      <H1 sub="Each pharmacy gets its own QR code to put on the counter. When someone scans it, we count the scan, and credit the pharmacy with the payment and Pove call that follow (for 30 days).">Pharmacy QR codes</H1>
      {setupErr && <p role="alert" className="mb-3 rounded-lg bg-check-bg px-3 py-2 text-sm font-semibold text-check-text">{setupErr}</p>}
      {typeof sp.err === "string" && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{sp.err}</p>}
      {added && (
        <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">
          {added.name} added. <a href={`/admin/print/pharmacy/${added.id}`} target="_blank" className="underline">Print its QR cards</a>.
        </p>
      )}

      <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Card>
          <h2 className="mb-3 text-base font-semibold">Add a pharmacy</h2>
          <form action={addPartnerAction} className="grid gap-3">
            <input name="name" required placeholder="Pharmacy name, e.g. HealthPlus Yaba" className={aInput} />
            <input name="area" placeholder="Area, e.g. Yaba, Lagos" className={aInput} />
            <input name="contact" placeholder="Contact person (optional)" className={aInput} />
            <input name="phone" inputMode="tel" placeholder="Phone (optional)" className={aInput} />
            <SubmitButton className={aBtn}>Add pharmacy</SubmitButton>
          </form>
        </Card>
        <Card>
          <h2 className="mb-1 text-base font-semibold">{list.length} {list.length === 1 ? "pharmacy" : "pharmacies"}</h2>
          <p className="mb-2 text-sm text-muted">{total.scans} scans · {total.calls} Pove calls · {naira(total.naira)} paid, in all.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-[12px] text-muted uppercase">
                <tr><th className="py-2 pr-2 font-semibold">Pharmacy</th><th className="px-2 font-semibold">Scans</th><th className="px-2 font-semibold">People</th><th className="px-2 font-semibold">Calls</th><th className="px-2 font-semibold">Paid</th><th /></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => {
                  const s = stats[p.id] ?? EMPTY;
                  return (
                    <tr key={p.id} className="align-middle">
                      <td className="py-3 pr-2">
                        <b className="block">{p.name}</b>
                        <span className="block text-muted">{[p.area, p.contact_name, p.phone].filter(Boolean).join(" · ") || "No details"}</span>
                        <span className="block font-mono text-[12px] text-subtle">{host}/p/{p.code}</span>
                      </td>
                      <td className="px-2"><b>{s.scans}</b><span className="block text-[12px] text-muted">{s.scans30} in 30 days</span></td>
                      <td className="px-2 font-semibold">{s.people}</td>
                      <td className="px-2 font-semibold">{s.calls}</td>
                      <td className="px-2"><b>{naira(s.naira)}</b><span className="block text-[12px] text-muted">{s.payments} {s.payments === 1 ? "payment" : "payments"}</span></td>
                      <td className="py-3 pl-2">
                        <div className="flex flex-wrap justify-end gap-2">
                          {!p.active && <Badge tone="warn">Paused</Badge>}
                          <a href={`/admin/print/pharmacy/${p.id}`} target="_blank" className={aBtnQuiet}>Print cards</a>
                          <form action={partnerActiveAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "no" : "yes"} /><SubmitButton className={aBtnQuiet}>{p.active ? "Pause" : "Activate"}</SubmitButton></form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!list.length && !setupErr && <tr><td colSpan={6} className="py-3 text-muted">No pharmacies yet. Add your first one on the left.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <p className="text-sm text-muted">Scans: every time the code is scanned. People: different phones. Calls and payments are counted when someone who scanned goes on to talk to Pove or pay, within 30 days. A paused code still opens Poveon but isn&apos;t counted.</p>
    </>
  );
}
