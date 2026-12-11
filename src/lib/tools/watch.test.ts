import { describe, expect, it } from "vitest";
import { alerts, bpStatus, statusWord, sugarStatus, sugarToMgdl } from "./watch";

describe("family watch", () => {
  it("judges blood pressure at home thresholds", () => {
    expect(bpStatus(128, 80)).toBe("good");
    expect(bpStatus(140, 80)).toBe("check");
    expect(bpStatus(165, 95)).toBe("act");
    expect(bpStatus(185, 100)).toBe("urgent");
    expect(statusWord(bpStatus(85, 55), "bp", 85)).toBe("Low");
  });
  it("judges sugar by time", () => {
    expect(sugarStatus(110, "fasting")).toBe("good");
    expect(sugarStatus(130, "fasting")).toBe("check");
    expect(sugarStatus(130, "random")).toBe("good");
    expect(sugarStatus(65, "random")).toBe("act");
    expect(sugarStatus(50, "random")).toBe("urgent");
    expect(sugarToMgdl(7, "mmol/L")).toBe(126);
  });
  it("only alerts on readings that need action", () => {
    expect(alerts("check")).toBe(false);
    expect(alerts("act")).toBe(true);
  });
});
