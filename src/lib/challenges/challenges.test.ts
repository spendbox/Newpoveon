import { describe, expect, it } from "vitest";
import { CHALLENGES, GROUPS, challengeBySlug, searchChallenges } from "./index";
import { toolBySlug } from "@/lib/tools/registry";

describe("health challenge cards", () => {
  it("there are 60, with unique slugs", () => {
    expect(CHALLENGES.length).toBe(60);
    expect(new Set(CHALLENGES.map((c) => c.slug)).size).toBe(60);
  });
  it("every card has all its sections", () => {
    for (const c of CHALLENGES) {
      expect(GROUPS.some((g) => g.id === c.group), c.slug).toBe(true);
      expect(c.intro.length, c.slug).toBeGreaterThan(40);
      expect(c.first.length, c.slug).toBe(3);
      expect(c.understand.length, c.slug).toBeGreaterThanOrEqual(3);
      expect(c.urgent.length, c.slug).toBeGreaterThanOrEqual(1);
      expect(c.tell.length, c.slug).toBeGreaterThanOrEqual(2);
      expect(c.sources.length, c.slug).toBeGreaterThan(10);
      expect(c.words.length, c.slug).toBeGreaterThanOrEqual(3);
    }
  });
  it("tool links point to real tools", () => {
    for (const c of CHALLENGES) for (const t of c.tools ?? []) expect(toolBySlug(t), `${c.slug} -> ${t}`).not.toBeNull();
  });
  it("no card promises a cure or tells people to change medicines on their own", () => {
    const text = (c: (typeof CHALLENGES)[number]) => JSON.stringify(c).toLowerCase();
    for (const c of CHALLENGES) {
      expect(text(c), c.slug).not.toMatch(/guaranteed|miracle|100% cure|stop taking your (tablets|medicine)/);
    }
  });
  it("no card claims a doctor has reviewed it yet", () => {
    for (const c of CHALLENGES) expect(c.reviewed, c.slug).toBe(false);
  });
  it("each card is a reasonable length for a phone", () => {
    for (const c of CHALLENGES) { const words = JSON.stringify(c).split(/\s+/).length; expect(words, c.slug).toBeLessThan(900); }
  });
  it("every group has at least one card", () => { for (const g of GROUPS) expect(CHALLENGES.some((c) => c.group === g.id), g.id).toBe(true); });
  it("slugs find their card", () => expect(challengeBySlug("asthma")?.title).toBe("Asthma"));
});

describe("searching the cards", () => {
  const top = (t: string) => searchChallenges(t)[0]?.slug;
  it("finds by everyday words", () => {
    expect(top("sugar")).toBeTruthy();
    expect(searchChallenges("sugar").map((c) => c.slug)).toEqual(expect.arrayContaining(["type-2-diabetes", "prediabetes"]));
    expect(top("htn")).toMatch(/blood-pressure|high-blood/);
    expect(top("belle")).toBe("ulcer-and-acid");
    expect(top("waist pain")).toBe("back-pain");
    expect(top("cant sleep")).toBe("cant-sleep");
    expect(top("diab")).toBe("type-2-diabetes");
    expect(top("sickle")).toBe("sickle-cell");
    expect(top("expensive drugs")).toBe("expensive-medication");
    expect(top("nhis")).toBe("no-health-insurance");
  });
  it("finds sexual health problems by the words people use", () => {
    expect(top("erectile")).toBe("erection-problems");
    expect(top("premature")).toBe("premature-ejaculation");
    expect(top("std")).toBe("sexually-transmitted-infection");
    expect(top("fibroid")).toBe("painful-or-irregular-periods");
  });
  it("returns nothing for gibberish or a single letter", () => { expect(searchChallenges("zzzzq")).toEqual([]); expect(searchChallenges("a")).toEqual([]); });
  it("every card can be found by its own title", () => { for (const c of CHALLENGES) expect(searchChallenges(c.title).map((x) => x.slug), c.slug).toContain(c.slug); });
});
