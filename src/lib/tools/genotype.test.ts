import { describe, expect, it } from "vitest";
import { children } from "./genotype";

const odds = (a: Parameters<typeof children>[0], b: Parameters<typeof children>[1]) => Object.fromEntries(children(a, b).odds.map((o) => [o.g, o.n]));

describe("genotype match", () => {
  it("AS + AS gives 1 in 4 SS", () => expect(odds("AS", "AS")).toEqual({ AA: 1, AS: 2, SS: 1 }));
  it("AA + SS gives all carriers", () => expect(odds("AA", "SS")).toEqual({ AS: 4 }));
  it("AS + AC can give SC", () => expect(odds("AS", "AC")).toEqual({ AA: 1, AC: 1, AS: 1, SC: 1 }));
  it("order of parents doesn't matter", () => expect(odds("SC", "AA")).toEqual(odds("AA", "SC")));
});
