import { describe, expect, it } from "vitest";
import { homeClass, urgent, weekAverage, type Reading } from "./bp";

const r = (day: string, sys: number, dia: number, slot: "am" | "pm" = "am"): Reading => ({ day, slot, sys, dia });

describe("home blood pressure", () => {
  it("uses home thresholds (135/85)", () => {
    expect(homeClass(134, 84)).toBe("high-normal");
    expect(homeClass(135, 70)).toBe("high");
    expect(homeClass(120, 85)).toBe("high");
    expect(homeClass(118, 75)).toBe("normal");
    expect(homeClass(165, 90)).toBe("high2");
    expect(homeClass(150, 112)).toBe("very-high");
  });
  it("flags single urgent readings", () => {
    expect(urgent(181, 90)).toBe(true);
    expect(urgent(170, 105)).toBe(false);
  });
  it("drops day 1 and averages the rest", () => {
    const a = weekAverage([r("2026-12-01", 170, 100), r("2026-12-02", 130, 80), r("2026-12-02", 132, 82, "pm"), r("2026-12-03", 128, 78), r("2026-12-04", 130, 80)])!;
    expect(a.sys).toBe(130);
    expect(a.dia).toBe(80);
    expect(a.days).toBe(3);
    expect(a.enough).toBe(true);
  });
  it("needs 3 days after day 1", () => {
    expect(weekAverage([r("2026-12-01", 120, 80), r("2026-12-02", 120, 80)])!.enough).toBe(false);
    expect(weekAverage([])).toBeNull();
  });
});
