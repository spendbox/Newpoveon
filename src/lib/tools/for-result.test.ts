import { describe, expect, it } from "vitest";
import { challengeBySlug } from "@/lib/challenges";
import { LEARN_ORDER } from "@/content/learn";
import { helpersFor, MAPPED_SLUGS } from "./for-result";
import { toolBySlug } from "./registry";

describe("tools and plans beside each result", () => {
  it("every mapped tool and plan exists and is ready", () => {
    for (const [kind, s] of MAPPED_SLUGS) {
      if (kind === "tool") { expect(toolBySlug(s), s).toBeTruthy(); expect(toolBySlug(s)!.comingSoon, s).toBeFalsy(); }
      else expect(challengeBySlug(s), s).toBeTruthy();
    }
  });
  it("every result guide has something to help with", () => {
    for (const id of LEARN_ORDER) expect(helpersFor(id).length, id).toBeGreaterThan(0);
  });
  it("smoking leads to the quit coach first", () => {
    expect(helpersFor("smoking")[0].href).toBe("/tools/quit-coach");
  });
});
