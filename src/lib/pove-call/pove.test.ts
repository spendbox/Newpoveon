import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT, turnNote } from "./prompt";
import { asSummary, cleanUtterance, expired, secondsLeft } from "./util";

describe("dr pove helpers", () => {
  it("counts the time left", () => {
    const start = new Date("2026-12-20T10:00:00Z").toISOString();
    expect(secondsLeft(start, 15, new Date("2026-12-20T10:10:00Z").getTime())).toBe(300);
    expect(secondsLeft(start, 15, new Date("2026-12-20T11:00:00Z").getTime())).toBe(0);
    expect(secondsLeft(null, 15)).toBe(900);
  });
  it("allows a minute of grace", () => {
    const start = "2026-12-20T10:00:00Z";
    expect(expired(start, 15, new Date("2026-12-20T10:15:30Z").getTime())).toBe(false);
    expect(expired(start, 15, new Date("2026-12-20T10:17:00Z").getTime())).toBe(true);
  });
  it("cleans what people say", () => {
    expect(cleanUtterance("  my   head \n hurts ")).toBe("my head hurts");
    expect(cleanUtterance(null)).toBe("");
  });
  it("keeps the safety rules in the prompt", () => {
    const p = SYSTEM_PROMPT + "\n" + turnNote({ minutesLeft: 1, urgentHint: true });
    expect(SYSTEM_PROMPT).not.toMatch(/\$\{/); // no per-turn values, so it can be cached
    expect(p).toContain("112");
    expect(p).toContain("Never tell anyone to start, stop, change or skip a medicine");
    expect(p).toContain("nearly up");
    expect(p).toContain("MAY DESCRIBE AN EMERGENCY");
  });
  it("only accepts a real summary", () => {
    expect(asSummary(null)).toBeNull();
    expect(asSummary({ headline: "x", told_me: [] })).not.toBeNull();
  });
});

import clips from "../voice/dr-pove-voice.json";
import { POVE_GREETING } from "./util";
describe("dr pove greeting recording", () => {
  it("matches the words Dr Pove says (re-record public/voice/dr-pove/greeting.mp3 if this fails)", () => {
    expect(clips.greeting).toBe(POVE_GREETING);
  });
});
