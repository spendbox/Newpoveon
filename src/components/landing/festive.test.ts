import { describe, expect, it } from "vitest";
import { isFestive } from "./festive";

describe("Christmas look on the landing page", () => {
  it("shows in December", () => {
    expect(isFestive(new Date("2026-12-25T12:00:00+01:00"))).toBe(true);
    expect(isFestive(new Date("2026-12-31T23:59:00+01:00"))).toBe(true);
  });
  it("goes back to normal at midnight on 1 January (Lagos time) and stays off", () => {
    expect(isFestive(new Date("2027-01-01T00:00:00+01:00"))).toBe(false);
    expect(isFestive(new Date("2027-06-01T12:00:00+01:00"))).toBe(false);
    expect(isFestive(new Date("2026-11-30T12:00:00+01:00"))).toBe(false);
  });
});
