import { describe, expect, it } from "vitest";
import { familySuggestions, summaryFromResults, type PersonView } from "./summary";

const card = (id: string, status: string) => ({ id, status, value: "secret 123", summary: "private words" });
const person = (o: Partial<PersonView>): PersonView => ({ key: "k", name: "Ada Obi", note: null, you: false, hidden: false, areas: [], checkedAt: null, ...o });

describe("family summary", () => {
  it("keeps only safe areas, status only, worst wins", () => {
    const a = summaryFromResults({ cards: [card("bp", "good"), card("bp", "act"), card("mood", "act"), card("alcohol", "check"), card("kidney", "act"), card("sleep", "check")] });
    expect(a).toEqual([{ area: "bp", status: "act" }, { area: "sleep", status: "check" }]);
    expect(JSON.stringify(a)).not.toMatch(/secret|private/);
  });
  it("ignores junk", () => {
    expect(summaryFromResults(null)).toEqual([]);
    expect(summaryFromResults({ cards: [{ id: "bp", status: "weird" }, null] })).toEqual([]);
  });
  it("suggests from shared areas, act first, nothing from hidden people or yourself", () => {
    const list = familySuggestions([
      person({ key: "a", name: "Ada Obi", areas: [{ area: "sleep", status: "act" }, { area: "bp", status: "check" }] }),
      person({ key: "b", name: "Bayo", areas: [{ area: "diabetes", status: "act" }] }),
      person({ key: "c", name: "Chi", hidden: true }),
      person({ key: "d", name: "Me", you: true, areas: [{ area: "bp", status: "act" }] }),
      person({ key: "e", name: "Emeka" }),
    ], "fam1");
    expect(list[0].tone).toBe("act");
    expect(list.some((s) => s.title.includes("Chi"))).toBe(false);
    expect(list.some((s) => s.title.startsWith("Me"))).toBe(false);
    expect(list.some((s) => s.title.includes("Ada's blood pressure"))).toBe(true);
    expect(list.some((s) => s.title.includes("Invite Emeka"))).toBe(true);
  });
});
