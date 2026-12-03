import { describe, expect, it } from "vitest";
import { cardImage, PERSONALITIES, PERSONALITY_IDS, personalityFor, shareText } from "./personality";

describe("health personality", () => {
  it("picks from lifestyle answers", () => {
    expect(personalityFor({ active_days: "5+", sleep_hours: "7-9" })).toBe("lion");
    expect(personalityFor({ active_days: "2-4", sleep_hours: "lt6" })).toBe("hustler");
    expect(personalityFor({ active_days: "5+", sleep_hours: "6-7" })).toBe("eagle");
    expect(personalityFor({ active_days: "2-4", sleep_hours: "7-9", veg_daily: "yes" })).toBe("baobab");
    expect(personalityFor({ active_days: "0-1", sleep_hours: "lt6" })).toBe("owl");
    expect(personalityFor({ active_days: "0-1", sleep_hours: "7-9", who1: "4", who5: "4" })).toBe("jollof");
    expect(personalityFor({ active_days: "0-1", sleep_hours: "gt9", who2: "3" })).toBe("tortoise");
    expect(personalityFor({ active_days: "2-4", sleep_hours: "6-7", veg_daily: "no" })).toBe("spirit");
  });

  it("gives everyone a personality, even with no answers", () => {
    expect(personalityFor({})).toBe("spirit");
    const acts = ["0-1", "2-4", "5+", undefined], sleeps = ["lt6", "6-7", "7-9", "gt9", undefined], vegs = ["yes", "no", undefined];
    const seen = new Set<string>();
    for (const active_days of acts) for (const sleep_hours of sleeps) for (const veg_daily of vegs) for (const who1 of ["0", "5"]) for (const who2 of ["0", "5"]) {
      const a: Record<string, string> = { who1, who5: who1, who2 };
      if (active_days) a.active_days = active_days;
      if (sleep_hours) a.sleep_hours = sleep_hours;
      if (veg_daily) a.veg_daily = veg_daily;
      const p = personalityFor(a);
      expect(PERSONALITY_IDS).toContain(p);
      seen.add(p);
    }
    // Every one of the 8 can come up.
    expect(seen.size).toBe(8);
  });

  it("never mentions risk or numbers on the card", () => {
    for (const p of Object.values(PERSONALITIES)) {
      const text = [p.name, p.tagline, ...p.traits, p.power].join(" ").toLowerCase();
      expect(text).not.toMatch(/risk|heart age|diabetes|kidney|blood pressure|score/);
    }
  });

  it("links and images", () => {
    expect(cardImage("owl")).toBe("/personality/owl.png");
    expect(cardImage("owl", true)).toBe("/personality/owl-sm.png");
    expect(shareText("lion", "https://poveon.com")).toContain("https://poveon.com/personality/lion?utm_source=personality");
  });
});
