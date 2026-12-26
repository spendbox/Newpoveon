/**
 * The Poveon Network (SQL 52): how a payment for Pove minutes is priced and split.
 * Pure functions, no database: used by the payment code and tested on their own.
 *
 * Poveon keeps a fixed base fee per minute (set in Admin -> Network). An organisation sells at its
 * own price per minute, between the base fee and the highest price Poveon allows; the rest is its
 * share. A text chat costs the same as a number of minutes (3 by default), so it follows the same price.
 */

export const ORG_KINDS = [
  { key: "pharmacy", label: "Pharmacy" },
  { key: "lab", label: "Lab" },
  { key: "hospital", label: "Hospital" },
  { key: "clinic", label: "Clinic" },
  { key: "doctor", label: "Doctor" },
  { key: "other", label: "Other" },
] as const;
export type OrgKind = (typeof ORG_KINDS)[number]["key"];
export const isOrgKind = (k: unknown): k is OrgKind => ORG_KINDS.some((x) => x.key === k);
export const kindLabel = (k: string) => ORG_KINDS.find((x) => x.key === k)?.label ?? "Organisation";

export const DEFAULT_BASE_FEE = 300;
export const DEFAULT_ORG_MAX_PRICE = 1500;

export type NetworkSettings = { baseFee: number; maxPrice: number };
export type Split = {
  /** Naira per minute the customer pays. */
  pricePerMinute: number;
  amountKobo: number;
  /** Poveon's share. */
  baseKobo: number;
  /** The organisation's share (0 with no organisation). */
  orgKobo: number;
  /** Paystack pays the organisation's share straight to its sub-account. */
  direct: boolean;
};

/**
 * The price per minute an organisation's customer pays. No price of its own: Poveon's standard price.
 * Never below the base fee (Poveon always gets its fee) nor above the highest price allowed.
 */
export function orgPrice(org: { minute_price?: number | null } | null, standard: number, s: NetworkSettings): number {
  if (!org) return standard;
  const want = org.minute_price ?? standard;
  return Math.max(s.baseFee, Math.min(Math.max(s.maxPrice, s.baseFee), want));
}

/** How a purchase of some minutes is split between Poveon and the organisation, if any. */
export function splitFor(minutes: number, org: { minute_price?: number | null; paystack_subaccount?: string | null } | null, standard: number, s: NetworkSettings): Split {
  const pricePerMinute = orgPrice(org, standard, s);
  const amountKobo = pricePerMinute * minutes * 100;
  if (!org) return { pricePerMinute, amountKobo, baseKobo: amountKobo, orgKobo: 0, direct: false };
  const baseKobo = Math.min(amountKobo, s.baseFee * minutes * 100);
  const orgKobo = amountKobo - baseKobo;
  return { pricePerMinute, amountKobo, baseKobo, orgKobo, direct: Boolean(org.paystack_subaccount) && orgKobo > 0 };
}

/** Why an organisation's price can't be saved, or null when it's fine. Empty means "use Poveon's price". */
export function priceProblem(price: number | null, s: NetworkSettings): string | null {
  if (price === null) return null;
  if (!Number.isInteger(price) || price < 0) return "Please enter the price per minute as a whole number of naira.";
  if (price <= s.baseFee) return `The price must be more than Poveon's base fee of ₦${s.baseFee.toLocaleString("en-NG")} a minute.`;
  if (price > s.maxPrice) return `The highest price allowed is ₦${s.maxPrice.toLocaleString("en-NG")} a minute.`;
  return null;
}
