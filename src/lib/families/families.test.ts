import { describe, expect, it } from "vitest";
import { AGREEMENT, AGREEMENT_VERSION, NOT_SHARED, SHARED } from "./agreement";
import { cleanLabel, cleanName, emailOk, maskEmail, sameEmail } from "./util";

describe("family invitations", () => {
  it("only the invited email can accept, ignoring case and spaces", () => {
    expect(sameEmail("Dad@Example.com ", "dad@example.com")).toBe(true);
    expect(sameEmail("other@example.com", "dad@example.com")).toBe(false);
    expect(sameEmail(null, "dad@example.com")).toBe(false);
  });
  it("hides most of an email address", () => {
    expect(maskEmail("jackofot@gmail.com")).toBe("j******@gmail.com");
    expect(maskEmail("ab@x.com")).not.toContain("ab@");
  });
  it("checks emails and tidies names", () => {
    expect(emailOk("a@b.co")).toBe(true);
    expect(emailOk("not an email")).toBe(false);
    expect(cleanLabel("  Dad   the  great ")).toBe("Dad the great");
    expect(cleanName("x".repeat(80)).length).toBe(40);
  });
});

describe("the family agreement", () => {
  it("is versioned, covers opting out, and says what is and is not shared", () => {
    expect(AGREEMENT_VERSION).toMatch(/^\d{4}-\d{2}-v\d+$/);
    expect(SHARED.length).toBeGreaterThan(1);
    expect(NOT_SHARED.some((x) => /number/i.test(x))).toBe(true);
    const text = AGREEMENT.map((a) => a.points.join(" ")).join(" ").toLowerCase();
    expect(text).toContain("leave the family at any time");
    expect(text).toContain("hide your summary");
    expect(text).toContain("diagnosis");
  });
});
