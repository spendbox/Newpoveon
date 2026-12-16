import { describe, expect, it } from "vitest";
import { buckets, callSeconds, customerKey, poveUsage, usageBuckets, firstPayments, growth, lagosWhen, parseLagosLocal, previousRange, resolveRange, stepFor, summarise, toCsv, toLagosLocal, type Payment } from "./revenue";

const pay = (over: Partial<Payment>): Payment => ({
  id: Math.random().toString(36), table: "plan_purchases", source: "check", amountKobo: 150000, paidAt: "2026-11-20T10:00:00Z",
  name: null, email: "a@x.com", phone: null, memberCode: null, reference: null, via: "paystack", description: null,
  refundedAt: null, refundNote: null, enteredBy: null, status: null, ...over,
});

// 26 Nov 2026, 3:30pm in Lagos.
const now = new Date("2026-11-26T14:30:00Z");

describe("Lagos time", () => {
  it("reads and writes date-time inputs in Lagos time", () => {
    expect(parseLagosLocal("2026-11-26T09:00")!.toISOString()).toBe("2026-11-26T08:00:00.000Z");
    expect(parseLagosLocal("2026-11-26")!.toISOString()).toBe("2026-11-25T23:00:00.000Z");
    expect(parseLagosLocal("nope")).toBeNull();
    expect(toLagosLocal(now)).toBe("2026-11-26T15:30");
    expect(lagosWhen("2026-11-26T14:30:00Z")).toBe("26 Nov 2026, 3:30pm");
    expect(lagosWhen("2026-11-25T23:00:00Z")).toBe("26 Nov 2026, 12am");
  });
});

describe("ranges", () => {
  it("today starts at Lagos midnight", () => {
    const r = resolveRange("today", now);
    expect(r.from.toISOString()).toBe("2026-11-25T23:00:00.000Z");
    const p = previousRange(r)!;
    expect(p.from.toISOString()).toBe("2026-11-24T23:00:00.000Z");
    expect(p.to.getTime()).toBe(r.to.getTime() - 864e5); // yesterday, up to the same time
    expect(previousRange(resolveRange("7d", now))!.to.getTime()).toBe(now.getTime() + 1 - 7 * 864e5);
  });
  it("last month is the whole of October, compared with September", () => {
    const r = resolveRange("last-month", now);
    expect(r.from.toISOString()).toBe("2026-09-30T23:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-10-31T23:00:00.000Z");
    expect(previousRange(r)!.from.toISOString()).toBe("2026-08-31T23:00:00.000Z");
  });
  it("this month so far compares with the same days last month", () => {
    const r = resolveRange("month", now);
    const p = previousRange(r)!;
    expect(p.from.toISOString()).toBe("2026-09-30T23:00:00.000Z");
    expect(p.to.getTime() - p.from.getTime()).toBe(r.to.getTime() - r.from.getTime());
  });
  it("custom dates include the whole last day; bad input falls back to 30 days", () => {
    const r = resolveRange("custom", now, { from: "2026-11-01", to: "2026-11-02" });
    expect(r.to.getTime() - r.from.getTime()).toBe(2 * 864e5);
    expect(resolveRange("custom", now, { from: "2026-11-05", to: "2026-11-01" }).preset).toBe("30d");
    expect(resolveRange("bogus", now).preset).toBe("30d");
  });
  it("all time has no previous period", () => {
    expect(previousRange(resolveRange("all", now, undefined, new Date("2026-11-18T00:00:00Z")))).toBeNull();
  });
});

describe("totals", () => {
  it("takes refunds off and counts each person once", () => {
    const list = [
      pay({ amountKobo: 150000 }),
      pay({ amountKobo: 150000, email: "A@x.com " }),
      pay({ amountKobo: 12500000, source: "bio_age", email: "b@x.com", table: "offline_payments" }),
      pay({ amountKobo: 150000, email: "c@x.com", refundedAt: "2026-11-21T00:00:00Z" }),
    ];
    const s = summarise(list);
    expect(s.grossKobo).toBe(12950000);
    expect(s.refundKobo).toBe(150000);
    expect(s.netKobo).toBe(12800000);
    expect(s.payments).toBe(3);
    expect(s.refunds).toBe(1);
    expect(s.customers).toBe(2);
    expect(s.bySource.bio_age.netKobo).toBe(12500000);
  });
  it("counts new customers by their first-ever payment", () => {
    const old = pay({ paidAt: "2026-10-01T10:00:00Z" });
    const again = pay({ paidAt: "2026-11-20T10:00:00Z" });
    const fresh = pay({ email: "new@x.com", paidAt: "2026-11-21T10:00:00Z" });
    const r = { from: new Date("2026-11-01T00:00:00Z"), to: new Date("2026-12-01T00:00:00Z") };
    const s = summarise([again, fresh], r, firstPayments([old, again, fresh]));
    expect(s.customers).toBe(2);
    expect(s.newCustomers).toBe(1);
  });
  it("matches people by member ID or phone when there's no email", () => {
    expect(customerKey({ email: null, memberCode: "pv-abc", phone: null, name: null })).toBe("PV-ABC");
    expect(customerKey({ email: "", memberCode: null, phone: "+234 916 701", name: null })).toBe("234916701");
  });
  it("growth", () => {
    expect(growth(150, 100)).toBe(50);
    expect(growth(50, 100)).toBe(-50);
    expect(growth(50, 0)).toBeNull();
  });
});

describe("chart buckets", () => {
  it("picks hours, days, weeks or months by length", () => {
    expect(stepFor(resolveRange("today", now))).toBe("hour");
    expect(stepFor(resolveRange("30d", now))).toBe("day");
    expect(stepFor(resolveRange("year", now))).toBe("week");
    expect(stepFor({ from: new Date("2024-01-01"), to: now })).toBe("month");
  });
  it("adds kept payments into the right Lagos day and series", () => {
    const r = resolveRange("7d", now);
    const b = buckets([
      pay({ paidAt: "2026-11-25T23:30:00Z" }), // 12:30am on the 26th in Lagos
      pay({ paidAt: "2026-11-25T22:30:00Z", source: "lab_test", amountKobo: 2000000 }), // 11:30pm on the 25th
      pay({ paidAt: "2026-11-25T12:00:00Z", refundedAt: "2026-11-25T13:00:00Z" }),
    ], r);
    expect(b).toHaveLength(7);
    expect(b.at(-1)!.label).toBe("26 Nov");
    expect(b.at(-1)!.values).toEqual([0, 1500, 0, 0, 0]);
    expect(b.at(-2)!.values).toEqual([0, 0, 0, 20000, 0]);
    expect(b.at(-1)!.counts).toEqual([0, 1, 0, 0, 0]);
  });
  it("labels hours in 12-hour time", () => {
    const b = buckets([], resolveRange("today", now));
    expect(b[0].label).toBe("12am");
    expect(b[15].label).toBe("3pm");
  });
});

describe("CSV", () => {
  it("quotes values and blocks spreadsheet formulas", () => {
    const csv = toCsv([pay({ name: '=HYPERLINK("x")', reference: "CK-1" })]);
    expect(csv.split("\r\n")[0]).toContain('"Paid at (Lagos)"');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"Health check","1500"');
  });
});

describe("Dr. Pove minutes", () => {
  const r = { from: new Date("2026-11-20T00:00:00Z"), to: new Date("2026-11-27T00:00:00Z") };
  const call = (startedAt: string, o: Partial<{ endedAt: string | null; minutes: number; credit: boolean; chargedSeconds: number }> = {}) =>
    ({ startedAt, endedAt: null, minutes: 15, credit: true, chargedSeconds: 0, ...o });
  it("counts the minutes taken off, or how long an older paid call ran (never past its minutes)", () => {
    expect(callSeconds(call("2026-11-21T10:00:00Z", { chargedSeconds: 125 }))).toBe(125);
    expect(callSeconds(call("2026-11-21T10:00:00Z", { credit: false, endedAt: "2026-11-21T10:04:00Z" }))).toBe(240);
    expect(callSeconds(call("2026-11-21T10:00:00Z", { credit: false, minutes: 5, endedAt: "2026-11-21T11:00:00Z" }))).toBe(300);
    expect(callSeconds(call("2026-11-21T10:00:00Z", { credit: false }))).toBe(0);
  });
  it("adds up minutes sold, given free and used in the period, each once", () => {
    const payments = [
      pay({ source: "dr_pove", minutes: 20, amountKobo: 300000, paidAt: "2026-11-22T10:00:00Z", email: "a@x.ng" }),
      pay({ source: "dr_pove", minutes: 10, amountKobo: 150000, paidAt: "2026-11-23T10:00:00Z", email: "a@x.ng" }),
      pay({ source: "dr_pove", minutes: 60, amountKobo: 900000, paidAt: "2026-10-01T10:00:00Z" }), // before the period
      pay({ source: "check", paidAt: "2026-11-22T10:00:00Z" }),
    ];
    const u = poveUsage({
      calls: [call("2026-11-22T11:00:00Z", { chargedSeconds: 600 }), call("2026-11-01T11:00:00Z", { chargedSeconds: 900 })],
      gifts: [{ at: "2026-11-24T09:00:00Z", seconds: 600 }], trials: [{ at: "2026-11-25T09:00:00Z", seconds: 300 }], heldSeconds: 4200, ready: true,
    }, payments, r);
    expect(u).toEqual({ boughtSeconds: 1800, buyers: 1, giftSeconds: 600, gifts: 1, trialSeconds: 300, trials: 1, usedSeconds: 600, calls: 1, heldSeconds: 4200 });
  });
  it("puts minutes used into the right day", () => {
    const days = buckets([], r, "day");
    const m = usageBuckets([call("2026-11-22T11:00:00Z", { chargedSeconds: 90 })], days);
    expect(m.reduce((a, b) => a + b, 0)).toBe(1.5);
    expect(m.filter(Boolean)).toHaveLength(1);
  });
});
