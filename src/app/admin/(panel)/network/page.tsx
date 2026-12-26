export const dynamic = "force-dynamic";
import { SubmitButton } from "@/components/buttons";
import { site } from "@/config/site";
import { kindLabel, minPrice, ORG_KINDS, splitFor, type NetworkSettings } from "@/lib/network";
import { listPartners, networkSettings, partnerStats, type Partner, type PartnerStats } from "@/lib/partners";
import { listBanks, paystackConfigured, type Bank } from "@/lib/paystack";
import { callSettings } from "@/lib/pove-call/server";
import { addPartnerAction, networkSettingsAction, partnerActiveAction, payoutAction, updatePartnerAction } from "../../actions";
import { aBtn, aBtnQuiet, aInput, Badge, Card, H1 } from "../../ui";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const EMPTY: PartnerStats = { scans: 0, people: 0, scans30: 0, payments: 0, naira: 0, calls: 0, customers: 0, poveonNaira: 0, orgNaira: 0, owedNaira: 0 };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** The organisation's details (the same fields to add one or edit it). */
function OrgFields({ o, s, standard }: { o?: Partner; s: NetworkSettings; standard: number }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <label className="grid gap-1 text-[12.5px] font-semibold text-muted">Type
          <select name="kind" defaultValue={o?.kind ?? "pharmacy"} className={aInput}>{ORG_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select>
        </label>
        <label className="grid gap-1 text-[12.5px] font-semibold text-muted">Name
          <input name="name" required defaultValue={o?.name} placeholder="e.g. HealthPlus Yaba" className={aInput} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="area" defaultValue={o?.area ?? ""} placeholder="Area, e.g. Yaba, Lagos" className={aInput} />
        <input name="licence" defaultValue={o?.licence_no ?? ""} placeholder="Licence no. (PCN, MDCN)" className={aInput} />
        <input name="contact" defaultValue={o?.contact_name ?? ""} placeholder="Contact person" className={aInput} />
        <input name="phone" defaultValue={o?.phone ?? ""} inputMode="tel" placeholder="Phone" className={aInput} />
      </div>
      <input name="email" type="email" defaultValue={o?.email ?? ""} placeholder="Email" className={aInput} />
      <label className="grid gap-1 text-[12.5px] font-semibold text-muted">Their price per minute (₦)
        <input name="minute_price" inputMode="numeric" defaultValue={o?.minute_price ?? ""} placeholder={`Empty: Poveon's price, ₦${standard}`} className={aInput} />
        <span className="font-normal">From ₦{minPrice(s)} (base fee ₦{s.baseFee} + ₦{s.minMargin}) up to ₦{s.maxPrice}. They keep what&apos;s above the base fee.</span>
      </label>
      <textarea name="about" defaultValue={o?.about ?? ""} rows={2} maxLength={400} placeholder="A line about them for their page (optional)" className={`${aInput} py-2.5`} />
    </>
  );
}

/** The Poveon Network: organisations that offer Pove at their own price, Poveon's base fee, and how each payment is split. */
export default async function NetworkAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  let list: Partner[] = [];
  let setupErr = "";
  try { list = await listPartners(); } catch (e) { setupErr = (e as Error).message; }
  const [stats, s, call] = await Promise.all([
    setupErr ? Promise.resolve({} as Record<string, PartnerStats>) : partnerStats().catch(() => ({} as Record<string, PartnerStats>)),
    networkSettings(), callSettings(),
  ]);
  const standard = call.price;
  const edit = list.find((p) => p.id === one(sp.edit));
  const payout = list.find((p) => p.id === one(sp.payout));
  const banks: Bank[] = payout && paystackConfigured() ? await listBanks().catch(() => []) : [];
  const host = site.siteUrl.replace(/^https?:\/\//, "");
  const total = list.reduce((t, p) => { const x = stats[p.id] ?? EMPTY; return { naira: t.naira + x.naira, poveon: t.poveon + x.poveonNaira, org: t.org + x.orgNaira, owed: t.owed + x.owedNaira, customers: t.customers + x.customers }; }, { naira: 0, poveon: 0, org: 0, owed: 0, customers: 0 });
  const note = one(sp.added) ? "Organisation added. Next: add its bank account so its share is paid automatically." : one(sp.saved) ? "Saved." : one(sp.paid) ? "Bank account added. Its share of each payment now goes straight to it." : one(sp.settings) ? "Base fee and price range saved." : "";
  const ex = splitFor(10, { minute_price: Math.min(s.maxPrice, minPrice(s) + 250), paystack_subaccount: "x" }, standard, s);

  return (
    <>
      <H1 sub="Pharmacies, labs, hospitals, clinics and doctors offer Pove to their customers at their own price. Poveon keeps the base fee per minute; Paystack pays the rest straight to the organisation. A customer stays with the organisation that first brought them.">Poveon Network</H1>
      {setupErr && <p role="alert" className="mb-3 rounded-lg bg-check-bg px-3 py-2 text-sm font-semibold text-check-text">{setupErr}</p>}
      {one(sp.err) && <p role="alert" className="mb-3 rounded-lg bg-act-bg px-3 py-2 text-sm font-semibold text-act-text">{one(sp.err)}</p>}
      {note && <p className="mb-3 rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good-text">{note}</p>}

      {edit && (
        <Card className="mb-5">
          <h2 className="mb-3 text-base font-semibold">Edit {edit.name}</h2>
          <form action={updatePartnerAction} className="grid max-w-2xl gap-3">
            <input type="hidden" name="id" value={edit.id} />
            <OrgFields o={edit} s={s} standard={standard} />
            <div className="flex gap-2"><SubmitButton className={aBtn}>Save</SubmitButton><a href="/admin/network" className={aBtnQuiet}>Cancel</a></div>
          </form>
        </Card>
      )}

      {payout && (
        <Card className="mb-5">
          <h2 className="mb-1 text-base font-semibold">Bank account for {payout.name}</h2>
          <p className="mb-3 text-sm text-muted">Paystack checks the account and creates a sub-account. From then on, each payment from their customers is split when it&apos;s made: the base fee to Poveon, the rest to this account (Paystack&apos;s fee comes out of their share).</p>
          {!paystackConfigured() ? <p className="text-sm font-semibold text-act-text">Paystack isn&apos;t set up on this site yet, so accounts can&apos;t be added.</p> : (
            <form action={payoutAction} className="grid max-w-md gap-3">
              <input type="hidden" name="id" value={payout.id} />
              <select name="bank" required defaultValue="" className={aInput}>
                <option value="" disabled>Choose the bank</option>
                {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
              </select>
              <input name="account" required inputMode="numeric" pattern="\d{10}" maxLength={10} placeholder="10-digit account number" className={aInput} />
              <div className="flex gap-2"><SubmitButton className={aBtn}>Check and save</SubmitButton><a href="/admin/network" className={aBtnQuiet}>Cancel</a></div>
            </form>
          )}
        </Card>
      )}

      <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <div className="grid content-start gap-5">
          <Card>
            <h2 className="mb-1 text-base font-semibold">Poveon&apos;s base fee</h2>
            <p className="mb-3 text-sm text-muted">What Poveon keeps for every minute an organisation sells, and the price range they can sell at. You can change these at any time; they apply to new payments. A chat costs {call.chatMinutes} minutes.</p>
            <form action={networkSettingsAction} className="grid gap-3">
              <div className="grid grid-cols-3 gap-3">
                <label className="grid content-between gap-1 text-[12.5px] font-semibold text-muted">Base fee per minute (₦)<input name="base_fee" inputMode="numeric" defaultValue={s.baseFee} className={aInput} /></label>
                <label className="grid content-between gap-1 text-[12.5px] font-semibold text-muted">They add at least (₦)<input name="min_margin" inputMode="numeric" defaultValue={s.minMargin} className={aInput} /></label>
                <label className="grid content-between gap-1 text-[12.5px] font-semibold text-muted">Highest price (₦)<input name="max_price" inputMode="numeric" defaultValue={s.maxPrice} className={aInput} /></label>
              </div>
              <p className="text-[13px] text-muted">Lowest price an organisation can sell at: <b className="text-ink">₦{minPrice(s).toLocaleString("en-NG")} a minute</b>.</p>
              <SubmitButton className={aBtn}>Save</SubmitButton>
            </form>
            <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[13px] text-muted">
              Example: an organisation charging {naira(ex.pricePerMinute)} a minute sells 10 minutes for <b className="text-ink">{naira(ex.amountKobo / 100)}</b>: {naira(ex.baseKobo / 100)} to Poveon, {naira(ex.orgKobo / 100)} to them. A chat there costs {naira(ex.pricePerMinute * call.chatMinutes)}. Poveon&apos;s own price is {naira(standard)} a minute.
            </p>
          </Card>
          <Card>
            <h2 className="mb-3 text-base font-semibold">Add an organisation</h2>
            <form action={addPartnerAction} className="grid gap-3"><OrgFields s={s} standard={standard} /><SubmitButton className={aBtn}>Add organisation</SubmitButton></form>
          </Card>
        </div>

        <Card>
          <h2 className="mb-1 text-base font-semibold">{list.length} {list.length === 1 ? "organisation" : "organisations"}</h2>
          <p className="mb-2 text-sm text-muted">{total.customers} customers · {naira(total.naira)} paid: {naira(total.poveon)} to Poveon, {naira(total.org)} to organisations{total.owed ? <>, <b className="text-act-text">{naira(total.owed)} owed by Poveon</b></> : null}.</p>
          <div className="divide-y divide-line">
            {list.map((p) => {
              const x = stats[p.id] ?? EMPTY;
              const price = splitFor(1, p, standard, s).pricePerMinute;
              return (
                <div key={p.id} className="py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2"><b>{p.name}</b><Badge>{kindLabel(p.kind ?? "pharmacy")}</Badge>{!p.active && <Badge tone="warn">Paused</Badge>}</p>
                      <p className="text-sm text-muted">{[p.area, p.contact_name, p.phone, p.licence_no && `Licence ${p.licence_no}`].filter(Boolean).join(" · ") || "No details"}</p>
                      <p className="font-mono text-[12px] text-subtle">{host}/o/{p.code}</p>
                    </div>
                    <div className="text-right text-sm">
                      <b className="block">{naira(price)} / min</b>
                      <span className="text-muted">Chat {naira(price * call.chatMinutes)}{p.minute_price == null ? " · Poveon's price" : ""}</span>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4">
                    <span><b>{x.customers}</b> customers<span className="block text-muted">{x.scans} scans · {x.calls} calls</span></span>
                    <span><b>{naira(x.naira)}</b> paid<span className="block text-muted">{x.payments} payments</span></span>
                    <span><b>{naira(x.poveonNaira)}</b><span className="block text-muted">to Poveon</span></span>
                    <span><b>{naira(x.orgNaira)}</b><span className="block text-muted">to them{x.owedNaira ? <>, <b className="text-act-text">{naira(x.owedNaira)} owed</b></> : null}</span></span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {p.paystack_subaccount
                      ? <span className="text-[13px] font-semibold text-good-text">✓ Paid to {p.bank_name ?? "bank"} ••{p.account_last4}{p.account_name ? ` (${p.account_name})` : ""}</span>
                      : <a href={`/admin/network?payout=${p.id}`} className={aBtn}>Add bank account</a>}
                    <a href={`/admin/network?edit=${p.id}`} className={aBtnQuiet}>Edit</a>
                    <a href={`/o/${p.code}`} target="_blank" className={aBtnQuiet}>Their page</a>
                    <a href={`/admin/print/pharmacy/${p.id}`} target="_blank" className={aBtnQuiet}>Print QR</a>
                    {p.paystack_subaccount && <a href={`/admin/network?payout=${p.id}`} className={aBtnQuiet}>Change account</a>}
                    <form action={partnerActiveAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "no" : "yes"} /><SubmitButton className={aBtnQuiet}>{p.active ? "Pause" : "Activate"}</SubmitButton></form>
                  </div>
                </div>
              );
            })}
            {!list.length && !setupErr && <p className="py-3 text-muted">No organisations yet. Add the first one on the left.</p>}
          </div>
        </Card>
      </div>
      <p className="text-sm text-muted">Customers: people whose first purchase came through the organisation (its QR code or its page); their later purchases use its price too. Without a bank account, payments are still taken at its price, and its share shows as owed by Poveon until you pay it.</p>
    </>
  );
}
