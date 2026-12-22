import { describe, expect, it } from "vitest";
import { ability, checkIQ, LEVELS, makePuzzle, OPTIONS, PUZZLES, puzzles } from "./iq";

const ok = (c: { shape: number; count: number; size: number; fill: number }) =>
  c.shape >= 0 && c.shape <= 5 && c.count >= 1 && c.count <= 6 && c.size >= 0 && c.size <= 2 && c.fill >= 0 && c.fill <= 2;
const key = (c: object) => JSON.stringify(c);

describe("IQ puzzles", () => {
  it("are the same for the same seed and different for another", () => {
    expect(key(makePuzzle("a", 3))).toBe(key(makePuzzle("a", 3)));
    expect(key(puzzles("a"))).not.toBe(key(puzzles("b")));
  });
  it("always have 8 different choices, exactly one right, all drawable", () => {
    for (let s = 0; s < 60; s++) {
      for (const [i, p] of puzzles(`seed${s}`).entries()) {
        expect(p.level).toBe(LEVELS[i]);
        expect(p.grid).toHaveLength(8);
        expect(p.options).toHaveLength(OPTIONS);
        expect(new Set(p.options.map(key)).size).toBe(OPTIONS);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        expect([...p.grid, ...p.options].every(ok)).toBe(true);
      }
    }
  });
  it("puts the right answer in a different place each time", () => {
    const spots = new Set(puzzles("spread").map((p) => p.answer));
    expect(spots.size).toBeGreaterThan(3);
  });
  it("follows its rules: the answer completes the third row like the first two", () => {
    // Every attribute in the answer either repeats a constant, or is the one value missing from row 3
    // (rotating sets), or continues the row's step, or is the sum of the first two (counts).
    for (let s = 0; s < 40; s++) {
      for (const p of puzzles(`rule${s}`)) {
        const ans = p.options[p.answer];
        for (const a of ["shape", "count", "size", "fill"] as const) {
          const row1 = [p.grid[0][a], p.grid[1][a], p.grid[2][a]];
          const [x, y] = [p.grid[6][a], p.grid[7][a]];
          const v = ans[a];
          const fits = (row1.every((q) => q === row1[0]) && x === row1[0] && y === row1[0] && v === row1[0])
            || (new Set(row1).size === 3 && new Set([x, y, v]).size === 3 && [x, y, v].every((q) => row1.includes(q)))
            || (v - y === y - x && Math.abs(y - x) === 1)
            || (a === "count" && v === x + y);
          expect(fits).toBe(true);
        }
      }
    }
  });
});

describe("IQ scoring", () => {
  it("gives sensible scores: more right is higher, guessing is low, all right is high", () => {
    const n = (k: number) => Array.from({ length: PUZZLES }, (_, i) => i < k);
    expect(ability(n(20))).toBeGreaterThan(1.8);
    expect(ability(n(0))).toBeLessThan(-1.8);
    const typical = ability([...n(10), false, true, false, false, false, false, false, false, false, false].slice(0, 20));
    expect(Math.abs(typical)).toBeLessThan(0.6);
    expect(ability(n(14))).toBeGreaterThan(ability(n(10)));
  });
  it("marks answers against the puzzles and refuses made-up ones", () => {
    const ps = puzzles("mark");
    const all = checkIQ("mark", ps.map((p) => p.answer))!;
    expect(all.note).toBe("20 of 20 puzzles right");
    expect(all.score).toBeGreaterThanOrEqual(130);
    const none = checkIQ("mark", ps.map(() => -1))!;
    expect(none.score).toBeLessThanOrEqual(75);
    expect(checkIQ("mark", ps.slice(1).map((p) => p.answer))).toBeNull();
    expect(checkIQ("mark", ps.map(() => 9))).toBeNull();
  });
});
