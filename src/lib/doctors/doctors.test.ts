import { describe, expect, it } from "vitest";
import { cleanBody, cleanFee, DOCTOR_AGREEMENT, looksUrgent } from "./util";

describe("doctors", () => {
  it("spots emergency wording", () => {
    expect(looksUrgent("I have chest pain since morning")).toBe(true);
    expect(looksUrgent("my face is drooping and speech is slurred")).toBe(true);
    expect(looksUrgent("I feel like ending my life")).toBe(true);
    expect(looksUrgent("I want to end my life")).toBe(true);
    expect(looksUrgent("mild headache after work")).toBe(false);
  });
  it("cleans text and fees", () => {
    expect(cleanBody("  hello  \r\n there ", 50)).toBe("hello\n there");
    expect(cleanBody("x".repeat(5000), 100)).toHaveLength(100);
    expect(cleanFee("₦ 15,000")).toBe(15000);
    expect(cleanFee("abc")).toBeNull();
    expect(cleanFee("0")).toBeNull();
  });
  it("tells patients the data is theirs and what is shared", () => {
    const t = JSON.stringify(DOCTOR_AGREEMENT);
    expect(t).toMatch(/belongs to you/);
    expect(t).toMatch(/call 112/);
    expect(t).toMatch(/raw answers/);
  });
});
