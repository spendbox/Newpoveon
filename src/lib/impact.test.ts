import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/supabase/server", () => ({ supabaseAdmin: () => ({}) }));
import { callSeconds, proofStats, roundDown } from "./impact";

describe("landing proof numbers", () => {
  it("rounds down, never up", () => {
    expect(roundDown(57)).toBe(50);
    expect(roundDown(149)).toBe(100);
    expect(roundDown(1234)).toBe(1200);
    expect(roundDown(35_900)).toBe(35_000);
  });
  it("hides numbers that are too small, and needs at least two", () => {
    expect(proofStats({ calls: 5, minutes: 40, checklists: 30, tests: 2, medPlans: 1 })).toEqual([]);
    expect(proofStats({ calls: 5, minutes: 400, checklists: 30, tests: 2, medPlans: 1 })).toEqual([]);
    const s = proofStats({ calls: 90, minutes: 1234, checklists: 87, tests: 10, medPlans: 60 });
    expect(s.map((x) => x.value)).toEqual([1200, 80, 60]);
  });
  it("counts call time without going over what was bought", () => {
    expect(callSeconds({ started_at: "2026-01-01T10:00:00Z", ended_at: "2026-01-01T10:04:00Z", charged_seconds: 100, minutes: 10 })).toBe(240);
    expect(callSeconds({ started_at: "2026-01-01T10:00:00Z", ended_at: "2026-01-01T11:00:00Z", charged_seconds: 0, minutes: 5 })).toBe(300);
  });
});
