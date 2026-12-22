import { describe, expect, it } from "vitest";
import { checkFocus, words, WORDS, LIMIT_MS } from "./focus";
import { checkReaction, delay } from "./reaction";

describe("reaction time", () => {
  it("waits 1.5 to 4 seconds, different each try and each play", () => {
    const a = Array.from({ length: 10 }, (_, i) => delay("seedA", i));
    expect(a.every((d) => d >= 1500 && d <= 4000)).toBe(true);
    expect(new Set(a).size).toBeGreaterThan(5);
    expect(delay("seedA", 0)).toBe(delay("seedA", 0));
    expect(delay("seedB", 0)).not.toBe(delay("seedA", 0));
  });
  it("scores by the middle time: a typical adult is about average", () => {
    const r = checkReaction("s", { times: [280, 300, 310, 295, 330], early: 0 })!;
    expect(r.score).toBeGreaterThanOrEqual(95);
    expect(r.score).toBeLessThanOrEqual(105);
    expect(r.note).toBe("Your average reaction: 300 ms");
    const fast = checkReaction("s", { times: [220, 230, 225, 240, 900], early: 1 })!;
    expect(fast.score).toBeGreaterThan(115); // one slow tap doesn't spoil it
    expect(fast.parts[3].value).toBe("1");
  });
  it("refuses times nobody can make, or the wrong number of taps", () => {
    expect(checkReaction("s", { times: [50, 300, 300, 300, 300], early: 0 })).toBeNull();
    expect(checkReaction("s", { times: [300, 300, 300], early: 0 })).toBeNull();
    expect(checkReaction("s", { times: [300, 300, 300, 300, 300] })).toBeNull();
    expect(checkReaction("s", "nope")).toBeNull();
  });
});

describe("focus test", () => {
  it("makes 24 words, half clashing, new each play, never the same ink three times running", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const w = words(seed);
      expect(w).toHaveLength(WORDS);
      expect(w.filter((x) => x.clash)).toHaveLength(12);
      expect(w.every((x) => (x.word === x.ink) === !x.clash)).toBe(true);
      for (let i = 2; i < w.length; i++) expect(w[i].ink === w[i - 1].ink && w[i].ink === w[i - 2].ink).toBe(false);
    }
    expect(words("a").map((x) => x.word).join()).not.toBe(words("b").map((x) => x.word).join());
  });
  it("checks right and wrong answers from the seed; a typical adult is about average", () => {
    const w = words("seed1");
    const typical = w.map((x, i) => ({ c: i === 5 ? (x.ink + 1) % 4 : x.ink, ms: x.clash ? 960 : 840 }));
    const r = checkFocus("seed1", typical)!;
    expect(r.note).toMatch(/^23 of 24 right · 8\d\d ms a word$/);
    expect(r.score).toBeGreaterThanOrEqual(93);
    expect(r.score).toBeLessThanOrEqual(107);
    const sharp = checkFocus("seed1", w.map((x) => ({ c: x.ink, ms: x.clash ? 700 : 650 })))!;
    expect(sharp.score).toBeGreaterThan(115);
    const readingTheWord = checkFocus("seed1", w.map((x) => ({ c: x.word, ms: 800 })))!;
    expect(readingTheWord.score).toBeLessThan(75);
  });
  it("refuses made-up answers", () => {
    const w = words("x");
    expect(checkFocus("x", w.slice(1).map((x) => ({ c: x.ink, ms: 800 })))).toBeNull();
    expect(checkFocus("x", w.map((x) => ({ c: x.ink, ms: 20 })))).toBeNull();
    expect(checkFocus("x", w.map(() => ({ c: -1, ms: 500 })))).toBeNull();
    expect(checkFocus("x", w.map(() => ({ c: -1, ms: LIMIT_MS })))!.score).toBeLessThan(70);
  });
});
