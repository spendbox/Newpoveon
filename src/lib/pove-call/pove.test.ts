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

import { takeSentences, forSpeech } from "./util";
import { splitTags } from "./server";
import { resultsLines } from "./context";

describe("fast replies", () => {
  it("speaks whole sentences as soon as they arrive", () => {
    expect(takeSentences("I see. How long has")).toEqual({ out: ["I see."], rest: "How long has" });
    expect(takeSentences("How long has it hurt?")).toEqual({ out: [], rest: "How long has it hurt?" });
    expect(takeSentences("How long has it hurt?", true)).toEqual({ out: ["How long has it hurt?"], rest: "" });
    expect(takeSentences("Okay. Thank you for that. Next")).toEqual({ out: ["Okay. Thank you for that."], rest: "Next" });
  });
  it("takes the tags off and holds back a tag still arriving", () => {
    expect(splitTags("Call 112 now. [EMERGENCY] [END]")).toEqual({ shown: "Call 112 now.  ", emergency: true, end: true });
    expect(splitTags("Please go now. [EMER").shown).toBe("Please go now. ");
    expect(splitTags("All good.").emergency).toBe(false);
  });
  it("says 112 as one one two", () => {
    expect(forSpeech("call 112 now")).toBe("call one-one-two now");
    expect(forSpeech("Poveon")).toBe("Pov-eon");
  });
});

describe("what Dr Pove knows", () => {
  it("reads health check results as plain lines", () => {
    const lines = resultsLines({ version: 1, age: 45, sex: "male", heart: null, heartNote: null, reminders: [], selfHarmFlag: false,
      cards: [{ id: "bp", topic: "Blood pressure", status: "act", value: "152/96", summary: "High.", basis: "", next: {} as never, sensitive: false }] } as never);
    expect(lines[0]).toBe("Age 45, male.");
    expect(lines[1]).toContain("Blood pressure: 152/96, needs action");
  });
});
