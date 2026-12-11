import { describe, expect, it } from "vitest";
import { bpmFromTaps, estimateBpm, fingerOn, type Sample } from "./pulse";

/** A fake fingertip signal: dips at `bpm`, slow drift, a little noise, at `fps` frames a second. */
function signal(bpm: number, seconds = 20, fps = 30, noise = 0.15, seed = 1): Sample[] {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  const out: Sample[] = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps;
    const beat = Math.pow(Math.abs(Math.sin(Math.PI * t * (bpm / 60))), 8); // one sharp pulse per beat
    out.push({ t, v: 180 + 3 * Math.sin(t * 0.4) - 2 * beat + noise * rand() });
  }
  return out;
}

describe("camera pulse", () => {
  it.each([55, 72, 88, 110, 140])("finds %i bpm", (bpm) => {
    const r = estimateBpm(signal(bpm));
    expect(r).not.toBeNull();
    expect(Math.abs(r!.bpm - bpm)).toBeLessThanOrEqual(3);
    expect(r!.quality).toBeGreaterThanOrEqual(0.8);
  });

  it("works at a lower frame rate", () => {
    const r = estimateBpm(signal(75, 20, 15));
    expect(Math.abs(r!.bpm - 75)).toBeLessThanOrEqual(3);
  });

  it("gives up on pure noise", () => {
    let s = 7;
    const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
    const noise: Sample[] = Array.from({ length: 600 }, (_, i) => ({ t: i / 30, v: 180 + rand() * 4 }));
    const r = estimateBpm(noise);
    expect(r === null || r.quality < 0.6).toBe(true);
  });

  it("needs enough samples", () => {
    expect(estimateBpm(signal(70, 1))).toBeNull();
  });
});

describe("tap pulse", () => {
  it("uses the middle gap and ignores a double tap", () => {
    const taps = [0, 0.8, 1.6, 1.7, 2.4, 3.2, 4.0, 4.8, 5.6];
    expect(bpmFromTaps(taps)).toBe(75);
  });
  it("needs several taps", () => expect(bpmFromTaps([0, 1, 2])).toBeNull());
});

describe("finger check", () => {
  it("knows a red, lit fingertip", () => expect(fingerOn(200, 40, 30)).toBe(true));
  it("knows an open camera", () => expect(fingerOn(120, 110, 100)).toBe(false));
});
