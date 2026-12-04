import { describe, expect, it } from "vitest";
import { LIBRARY } from "./library";
import { deck, eligible, profileFrom, todaysCards } from "./pick";
import type { Profile } from "./types";

const P = (flags: string[], sex: Profile["sex"] = "male", age = 40): Profile => ({ flags: new Set(flags) as Profile["flags"], sex, age });

describe("card library", () => {
  it("has 400 cards with unique ids and no empty text", () => {
    expect(LIBRARY.length).toBe(400);
    expect(new Set(LIBRARY.map((c) => c.id)).size).toBe(LIBRARY.length);
    for (const c of LIBRARY) {
      expect(c.title.length, c.id).toBeGreaterThan(5);
      expect(c.body.length, c.id).toBeGreaterThan(15);
      expect(c.why.length, c.id).toBeGreaterThan(15);
      expect(c.title.length, c.id).toBeLessThanOrEqual(70);
    }
  });

  it("never puts results or numbers about the person in shareable text", () => {
    for (const c of LIBRARY) expect(`${c.title} ${c.body} ${c.why}`, c.id).not.toMatch(/\byour (score|risk)s?\b/i);
  });

  it("every card can reach somebody", () => {
    const everyone = P(["bp", "bpUnknown", "sugar", "diabetes", "weight", "heart", "kidney", "sleep", "snore", "mood", "worry", "lowWellbeing", "alcohol", "drinks", "smoke", "inactive", "lowVeg"], "female", 70);
    const men = P([...everyone.flags], "male", 70);
    for (const c of LIBRARY) expect(eligible(c, everyone) || eligible(c, men), c.id).toBe(true);
  });
});

describe("picking", () => {
  it("keeps cards for smokers away from non-smokers", () => {
    expect(deck(P([]), "u1").some((x) => x.card.topic === "smoke")).toBe(false);
    expect(deck(P(["smoke"]), "u1")[0].card.topic).toBe("smoke");
  });

  it("respects sex and age", () => {
    const young = deck(P([], "male", 25), "u1").map((x) => x.card.id);
    expect(young).not.toContain("checks-4"); // cervical screening
    expect(young).not.toContain("checks-7"); // prostate, from 40
    expect(deck(P([], "female", 30), "u1").map((x) => x.card.id)).toContain("checks-4");
  });

  it("gives three different cards, the same all day, with a habit first", () => {
    const p = P(["bp", "sleep"]);
    const a = todaysCards(p, "u1", "2026-12-04");
    expect(a).toHaveLength(3);
    expect(new Set(a.map((x) => x.card.id)).size).toBe(3);
    expect(a[0].card.kind).toBe("habit");
    expect(a[1].reason).not.toBeNull();
    expect(todaysCards(p, "u1", "2026-12-04").map((x) => x.card.id)).toEqual(a.map((x) => x.card.id));
    expect(todaysCards(p, "u1", "2026-12-05").map((x) => x.card.id)).not.toEqual(a.map((x) => x.card.id));
  });

  it("doesn't repeat a personal card for weeks", () => {
    const p = P(["bp", "sugar", "weight"]);
    const seen = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const day = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
      todaysCards(p, "u1", day).forEach((x, slot) => { if (slot === 1) seen.set(x.card.id, (seen.get(x.card.id) ?? 0) + 1); });
    }
    expect(Math.max(...seen.values())).toBe(1);
  });

  it("mixes in each of the person's topics early", () => {
    const top = deck(P(["smoke", "sleep", "bp"]), "u1").slice(0, 6).map((x) => x.flag);
    expect(new Set(top)).toEqual(new Set(["smoke", "sleep", "bp"]));
  });

  it("reads flags from answers and results", () => {
    const p = profileFrom({ smoking: "current", drinks: "yes", veg_daily: "no", snore: "yes" }, null);
    expect([...p.flags].sort()).toEqual(["drinks", "lowVeg", "smoke", "snore"]);
  });
});
