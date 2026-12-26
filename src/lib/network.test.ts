import { describe, expect, it } from "vitest";
import { orgPrice, priceProblem, splitFor } from "./network";

const s = { baseFee: 400, minMargin: 50, maxPrice: 1500 };

describe("Poveon Network pricing", () => {
  it("with no organisation, Poveon's own price and Poveon keeps it all", () => {
    expect(splitFor(10, null, 575, s)).toEqual({ pricePerMinute: 575, amountKobo: 575000, baseKobo: 575000, orgKobo: 0, direct: false });
  });
  it("splits an organisation's sale: base fee to Poveon, the rest to them", () => {
    const r = splitFor(10, { minute_price: 700, paystack_subaccount: "ACCT_x" }, 575, s);
    expect(r).toEqual({ pricePerMinute: 700, amountKobo: 700000, baseKobo: 400000, orgKobo: 300000, direct: true });
  });
  it("without a Paystack sub-account, Poveon owes the share instead", () => {
    expect(splitFor(10, { minute_price: 700, paystack_subaccount: null }, 575, s).direct).toBe(false);
  });
  it("an organisation with no price of its own sells at Poveon's price and earns the difference", () => {
    const r = splitFor(5, { minute_price: null }, 575, s);
    expect(r.pricePerMinute).toBe(575);
    expect(r.orgKobo).toBe(175 * 5 * 100);
  });
  it("never charges below base fee + margin or above the highest price (if settings change later)", () => {
    expect(orgPrice({ minute_price: 300 }, 575, s)).toBe(450);
    expect(orgPrice({ minute_price: 5000 }, 575, s)).toBe(1500);
    expect(splitFor(10, { minute_price: 300, paystack_subaccount: "ACCT_x" }, 575, s)).toMatchObject({ pricePerMinute: 450, orgKobo: 50 * 10 * 100, direct: true });
  });
  it("checks a price before saving it", () => {
    expect(priceProblem(null, s)).toBeNull();
    expect(priceProblem(700, s)).toBeNull();
    expect(priceProblem(450, s)).toBeNull();
    expect(priceProblem(449, s)).toMatch(/lowest price allowed is ₦450/);
    expect(priceProblem(2000, s)).toMatch(/highest price/);
  });
});
