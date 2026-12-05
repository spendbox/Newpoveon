import { describe, expect, it } from "vitest";
import { LIBRARY } from "@/lib/cards/library";
import { TOPIC_PAYOFF, TOPIC_LABEL } from "@/lib/cards/types";
import { cardsFor } from "@/lib/cards/view";
import { cleanPrefs, goalTopics, hasPrefs, KEEP_ORDER, KEEPS, respectKeeps, suggestGoals, whyLabel } from "./rules";

describe("your plan, your rules", () => {
  it("every hidden card exists and only action cards are hidden (facts and check-ups always stay)", () => {
    for (const k of KEEP_ORDER) for (const id of KEEPS[k].hides) {
      const c = LIBRARY.find((x) => x.id === id);
      expect(c, id).toBeTruthy();
      expect(["habit", "swap", "win", "challenge"]).toContain(c!.kind);
    }
  });

  it("never hides medicine or safety cards", () => {
    const all = KEEP_ORDER.flatMap((k) => KEEPS[k].hides);
    for (const id of ["sugar-13", "sugar-19", "bp-6", "bp-21", "heart-7", "heart-9"]) expect(all).not.toContain(id);
  });

  it("keeps the harm-reduction cards for things people keep", () => {
    const lib = respectKeeps(LIBRARY, ["fried", "drinks", "smoking"]);
    const ids = new Set(lib.map((c) => c.id));
    expect(ids.has("eat-46")).toBe(true); // suya without the extra oil
    expect(ids.has("alcohol-3")).toBe(true); // water between drinks
    expect(ids.has("smoke-10")).toBe(true); // smoke-free home
    expect(ids.has("eat-6")).toBe(false); // boiled plantain instead of fried
    expect(ids.has("alcohol-13")).toBe(false); // 7 alcohol-free days
    expect(ids.has("smoke-2")).toBe(false); // set a quit date
  });

  it("leaves the library alone when nothing is kept", () => {
    expect(respectKeeps(LIBRARY, [])).toBe(LIBRARY);
    expect(respectKeeps(LIBRARY, null)).toBe(LIBRARY);
  });

  it("cleans what the browser sends", () => {
    expect(cleanPrefs({ keep: ["fried", "nope", "fried"], why: "grandkids" })).toEqual({ goals: [], keep: ["fried"], why: "grandkids", whyText: null });
    expect(cleanPrefs({ keep: [], why: "own", whyText: "  Dance at my <b>daughter's</b> wedding  " })).toEqual({ goals: [], keep: [], why: "own", whyText: "Dance at my bdaughter's/b wedding" });
    expect(cleanPrefs({ keep: [], why: "own", whyText: "" })).toEqual({ goals: [], keep: [], why: null, whyText: null });
    expect(cleanPrefs({ keep: "fried", why: "family" })).toBeNull();
    expect(cleanPrefs({ keep: [], why: "hack" })).toBeNull();
    expect(cleanPrefs({ keep: [], why: "own", whyText: "x".repeat(200) })!.whyText).toHaveLength(60);
  });

  it("words the reason", () => {
    expect(whyLabel({ goals: [], keep: [], why: "family", whyText: null })).toBe("Be there for my family");
    expect(whyLabel({ goals: [], keep: [], why: "own", whyText: "See Lagos marathon" })).toBe("See Lagos marathon");
    expect(whyLabel(null)).toBeNull();
    expect(hasPrefs({ goals: [], keep: [], why: null, whyText: null })).toBe(false);
    expect(hasPrefs({ goals: [], keep: ["phone"], why: null, whyText: null })).toBe(true);
  });

  it("cleans goals: known ones only, no repeats, at most 3", () => {
    expect(cleanPrefs({ goals: ["move", "move", "nope", "sleep"], keep: [], why: "family" })!.goals).toEqual(["move", "sleep"]);
    expect(cleanPrefs({ goals: ["move", "sleep", "eat", "calm"], keep: [], why: "family" })).toBeNull();
    expect(hasPrefs({ goals: ["move"], keep: [], why: null, whyText: null })).toBe(true);
  });

  it("suggests goals from the check, most important first", () => {
    expect(suggestGoals(new Set(["inactive", "bp", "sleep", "weight"]))).toEqual(["bp", "weight", "move"]);
    expect(suggestGoals(new Set())).toEqual([]);
  });

  it("today's cards come from their goals", () => {
    const a = { dob: "1985-03-02", sex: "male" } as never;
    const { today } = cardsFor(a, null, "u1", "2026-12-05", LIBRARY, goalTopics(["sleep"]));
    expect(today).toHaveLength(3);
    expect(today.every((c) => c.topic === "sleep")).toBe(true);
    // A goal with too few cards for them still gives 3 cards.
    expect(cardsFor(a, null, "u1", "2026-12-05", LIBRARY, goalTopics(["smoke"])).today).toHaveLength(3);
  });

  it("every topic says what you get back", () => {
    for (const t of Object.keys(TOPIC_LABEL)) expect(TOPIC_PAYOFF[t as keyof typeof TOPIC_PAYOFF]).toBeTruthy();
  });
});
