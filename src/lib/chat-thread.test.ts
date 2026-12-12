import { describe, expect, it } from "vitest";
import { answerText, chatThread, checkBp, checkNumber, feetToCm, stemFor, toggleMulti } from "./chat-thread";
import { QUESTIONS, pruneAnswers, visibleQuestions, type MultiQuestion, type NumberQuestion, type Question } from "./questions";

const q = (id: string) => QUESTIONS.find((x) => x.id === id) as Question;

describe("chat thread", () => {
  it("stops at the first unanswered question", () => {
    const qs = [q("dob"), q("sex"), q("height")];
    expect(chatThread(qs, {}).current?.id).toBe("dob");
    const t = chatThread(qs, { dob: "1990-05-04", height: 170 });
    expect(t.past.map((x) => x.id)).toEqual(["dob"]);
    expect(t.current?.id).toBe("sex");
  });

  it("shows everything as past when the section is all answered", () => {
    const t = chatThread([q("dob"), q("sex")], { dob: "1990-05-04", sex: "female" });
    expect(t.current).toBeNull();
    expect(t.past).toHaveLength(2);
  });

  it("drops a question from the chat when an earlier answer means it no longer applies", () => {
    let a = pruneAnswers({ dob: "1980-01-01", sex: "male", bp_known: "yes", bp: { sbp: 130, dbp: 85 } });
    expect(visibleQuestions(a).some((x) => x.id === "bp")).toBe(true);
    a = pruneAnswers({ ...a, bp_known: "no" });
    expect(a.bp).toBeUndefined();
    expect(visibleQuestions(a).some((x) => x.id === "bp")).toBe(false);
  });
});

describe("answer words", () => {
  it("uses the option's own words", () => {
    const sex = q("sex");
    if (sex.kind !== "choice") throw new Error();
    expect(answerText(sex, sex.options[0].value)).toBe(sex.options[0].label);
  });
  it("shows numbers with their unit, and 'don't know'", () => {
    const waist = q("waist") as NumberQuestion;
    expect(answerText(waist, 88)).toBe("88 cm");
    if (waist.skipLabel) expect(answerText(waist, "unknown")).toBe(waist.skipLabel);
  });
  it("shows a reading and a date plainly", () => {
    expect(answerText(q("bp"), { sbp: 120, dbp: 80 })).toBe("120/80 mmHg");
    expect(answerText(q("dob"), "1990-05-04")).toBe("4 May 1990");
  });
  it("is empty when there's no answer", () => {
    expect(answerText(q("sex"), undefined)).toBe("");
  });
});

describe("question lead-ins", () => {
  it("shows the 'last 2 weeks' line once for a run of mood questions", () => {
    expect(stemFor(q("phq1"), undefined)).toMatch(/2 weeks/);
    expect(stemFor(q("phq2"), q("phq1"))).toBeNull();
    expect(stemFor(q("height"), undefined)).toBeNull();
  });
});

describe("checking what people type", () => {
  const weight = q("weight") as NumberQuestion;
  it("only saves numbers inside the limits", () => {
    expect(checkNumber(weight, "75").value).toBe(75);
    expect(checkNumber(weight, "7").problem).toBeTruthy();
    expect(checkNumber(weight, "abc").problem).toBeTruthy();
    expect(checkNumber(weight, "")).toEqual({});
  });
  it("turns feet and inches into centimetres", () => {
    const height = q("height") as NumberQuestion;
    expect(feetToCm(height, "5", "8")).toBe(173);
    expect(feetToCm(height, "", "")).toBeUndefined();
    expect(feetToCm(height, "9", "0")).toBeUndefined();
  });
  it("only accepts a sensible blood pressure", () => {
    expect(checkBp("120", "80")).toEqual({ sbp: 120, dbp: 80 });
    expect(checkBp("80", "120")).toBeUndefined();
    expect(checkBp("300", "80")).toBeUndefined();
    expect(checkBp("120", "")).toBeUndefined();
  });
  it("lets 'none of these' clear the other ticks", () => {
    const multi = QUESTIONS.find((x) => x.kind === "multi" && x.noneValue) as MultiQuestion | undefined;
    if (!multi) return;
    const other = multi.options.find((o) => o.value !== multi.noneValue)!.value;
    expect(toggleMulti(multi, [other], multi.noneValue!)).toEqual([multi.noneValue]);
    expect(toggleMulti(multi, [multi.noneValue!], other)).toEqual([other]);
    expect(toggleMulti(multi, [other], other)).toEqual([]);
  });
});
