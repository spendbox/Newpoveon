import { describe, expect, it } from "vitest";
import { labById, toBase } from "./labs";

const j = (id: string, v: number, unit?: string, sex: "male" | "female" = "female") => {
  const t = labById(id)!;
  return t.judge(unit ? toBase(t, v, unit) : v, sex);
};

describe("lab explainer", () => {
  it("reads fasting sugar in both units", () => {
    expect(j("fbs", 95).word).toBe("Normal");
    expect(j("fbs", 110).word).toBe("Prediabetes");
    expect(j("fbs", 7.2, "mmol/L").status).toBe("act");
  });
  it("uses sex-specific HDL and haemoglobin", () => {
    expect(j("hdl", 45, undefined, "male").status).toBe("good");
    expect(j("hdl", 45, undefined, "female").status).toBe("check");
    expect(j("hb", 12.5, undefined, "male").word).toBe("Low");
    expect(j("hb", 12.5, undefined, "female").word).toBe("Normal");
  });
  it("converts creatinine from µmol/L", () => {
    expect(j("creat", 80, "µmol/L").word).toBe("Normal");
    expect(j("creat", 150, "µmol/L").status).toBe("act");
  });
});
