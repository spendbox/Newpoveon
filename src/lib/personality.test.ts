import { describe, expect, it } from "vitest";
import { baseFor, cardImage, flavorFor, LEGACY_IDS, PERSONALITIES, PERSONALITY_IDS, personalityFor, shareText } from "./personality";

describe("health personality", () => {
  it("has 50 personalities, each with a name, three traits and colours", () => {
    expect(PERSONALITY_IDS).toHaveLength(50);
    for (const p of Object.values(PERSONALITIES)) {
      expect(p.name).toMatch(/^The /);
      expect(p.traits).toHaveLength(3);
      expect(p.bg).toMatch(/^#/);
    }
    expect(PERSONALITIES["sunny-lion"].name).toBe("The Sunny Lion");
    expect(PERSONALITIES["green-owl"].name).toBe("The Green Night Owl");
  });

  it("picks the character from activity and sleep", () => {
    expect(baseFor({ active_days: "5+", sleep_hours: "7-9" })).toBe("lion");
    expect(baseFor({ active_days: "5+", sleep_hours: "lt6" })).toBe("hustler");
    expect(baseFor({ active_days: "2-4", sleep_hours: "lt6" })).toBe("bee");
    expect(baseFor({ active_days: "0-1", sleep_hours: "lt6" })).toBe("owl");
    expect(baseFor({ active_days: "2-4", sleep_hours: "gt9" })).toBe("palm");
    expect(baseFor({})).toBe("spirit");
  });

  it("picks the flavour from feelings and food", () => {
    expect(flavorFor({ who1: "5", who2: "2", who5: "2" })).toBe("sunny");
    expect(flavorFor({ who1: "2", who2: "5", who5: "2" })).toBe("cool");
    expect(flavorFor({ who1: "2", who2: "2", who5: "5" })).toBe("curious");
    expect(flavorFor({ who1: "4", who2: "2", who5: "4" })).toBe("jollof");
    expect(flavorFor({ who1: "1", who2: "1", who5: "1", veg_daily: "yes" })).toBe("green");
  });

  it("spreads people across many personalities, and every one of the 50 can come up", () => {
    const seen = new Map<string, number>();
    const acts = ["0-1", "2-4", "5+"], sleeps = ["lt6", "6-7", "7-9", "gt9"], scale = ["0", "1", "2", "3", "4", "5"];
    let people = 0;
    for (const active_days of acts) for (const sleep_hours of sleeps) for (const veg_daily of ["yes", "no"])
      for (const who1 of scale) for (const who2 of scale) for (const who5 of scale) for (const dob of ["1980-01-01", "1995-06-30"]) {
        const p = personalityFor({ active_days, sleep_hours, veg_daily, who1, who2, who5, dob });
        seen.set(p, (seen.get(p) ?? 0) + 1);
        people++;
      }
    expect(seen.size).toBe(50);
    // No single personality takes more than 8% of the combinations.
    expect(Math.max(...seen.values()) / people).toBeLessThan(0.08);
  });

  it("never mentions risk or numbers on the card", () => {
    for (const p of Object.values(PERSONALITIES)) {
      const text = [p.name, p.tagline, ...p.traits, p.power].join(" ").toLowerCase();
      expect(text).not.toMatch(/risk|heart age|diabetes|kidney|blood pressure|score/);
    }
  });

  it("old links still lead somewhere", () => {
    for (const id of Object.values(LEGACY_IDS)) expect(PERSONALITY_IDS).toContain(id);
  });

  it("links and images", () => {
    expect(cardImage("cool-owl")).toBe("/personality/cool-owl.png");
    expect(cardImage("cool-owl", true)).toBe("/personality/cool-owl-sm.png");
    expect(shareText("sunny-lion", "https://poveon.com")).toContain("https://poveon.com/personality/sunny-lion?utm_source=personality");
  });
});
