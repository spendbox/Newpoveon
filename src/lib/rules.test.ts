import { describe, expect, it } from "vitest";
import { LIBRARY } from "@/lib/cards/library";
import { TOPIC_PAYOFF, TOPIC_LABEL } from "@/lib/cards/types";
import { cleanPrefs, hasPrefs, KEEP_ORDER, KEEPS, respectKeeps, whyLabel } from "./rules";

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
    expect(cleanPrefs({ keep: ["fried", "nope", "fried"], why: "grandkids" })).toEqual({ keep: ["fried"], why: "grandkids", whyText: null });
    expect(cleanPrefs({ keep: [], why: "own", whyText: "  Dance at my <b>daughter's</b> wedding  " })).toEqual({ keep: [], why: "own", whyText: "Dance at my bdaughter's/b wedding" });
    expect(cleanPrefs({ keep: [], why: "own", whyText: "" })).toEqual({ keep: [], why: null, whyText: null });
    expect(cleanPrefs({ keep: "fried", why: "family" })).toBeNull();
    expect(cleanPrefs({ keep: [], why: "hack" })).toBeNull();
    expect(cleanPrefs({ keep: [], why: "own", whyText: "x".repeat(200) })!.whyText).toHaveLength(60);
  });

  it("words the reason", () => {
    expect(whyLabel({ keep: [], why: "family", whyText: null })).toBe("Be there for my family");
    expect(whyLabel({ keep: [], why: "own", whyText: "See Lagos marathon" })).toBe("See Lagos marathon");
    expect(whyLabel(null)).toBeNull();
    expect(hasPrefs({ keep: [], why: null, whyText: null })).toBe(false);
    expect(hasPrefs({ keep: ["phone"], why: null, whyText: null })).toBe(true);
  });

  it("every topic says what you get back", () => {
    for (const t of Object.keys(TOPIC_LABEL)) expect(TOPIC_PAYOFF[t as keyof typeof TOPIC_PAYOFF]).toBeTruthy();
  });
});
