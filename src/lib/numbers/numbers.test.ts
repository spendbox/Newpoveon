import { describe, expect, it } from "vitest";
import { bodyNumbers, CARD_STATS, cleanName, milestoneText, validDob } from ".";

const today = "2026-12-05";
const stat = (n: ReturnType<typeof bodyNumbers>, k: string) => n.stats.find((s) => s.key === k)!;

describe("body in numbers", () => {
  it("adds up each stage of life", () => {
    const n = bodyNumbers({ dob: "1992-03-14", steps: "some", sleep: 7 }, today);
    // A 34-year-old: well over a billion beats, under 1.7 billion.
    expect(n.beats).toBeGreaterThan(1.3e9);
    expect(n.beats).toBeLessThan(1.7e9);
    expect(stat(n, "moons").big).toBe("429");
    expect(n.next.on > today).toBe(true);
    expect(milestoneText(1.55e9)).toBe("1.55 billionth");
    expect(milestoneText(1.6e9)).toBe("1.6 billionth");
  });
  it("uses their own steps, height and sleep", () => {
    const base = { dob: "1980-01-01" };
    const lazy = bodyNumbers({ ...base, steps: "low", sleep: 6 }, today);
    const busy = bodyNumbers({ ...base, steps: "very", sleep: 9, heightCm: 190 }, today);
    const km = (s: string) => Number(s.replace(/[^\d.]/g, ""));
    expect(km(stat(busy, "walked").big)).toBeGreaterThan(km(stat(lazy, "walked").big));
    expect(km(stat(busy, "sleep").big)).toBeGreaterThan(km(stat(lazy, "sleep").big));
    // Sleep is between a quarter and a half of life, never a flat third guess.
    const yrs = km(stat(busy, "sleep").big);
    expect(yrs).toBeGreaterThan(46 * 0.25);
    expect(yrs).toBeLessThan(46 * 0.5);
  });
  it("never puts age, risk or weight on the card", () => {
    const n = bodyNumbers({ dob: "1960-01-01" }, today);
    const card = n.stats.filter((s) => CARD_STATS.includes(s.key)).map((s) => `${s.big} ${s.small}`).join(" ");
    expect(card).not.toMatch(/risk|weight|bmi|\bage\b|years old|score|days lived/i);
  });
  it("checks dates and names", () => {
    expect(validDob("2030-01-01", today)).toBe(false);
    expect(validDob("1990-02-31", today)).toBe(false);
    expect(validDob("1990-02-28", today)).toBe(true);
    expect(cleanName("  Ada!! ")).toBe("Ada");
    expect(cleanName("")).toBeNull();
  });
});
