import "server-only";
import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { loadFonts } from "@/lib/share/card";
import { KIND_LABEL, TOPIC_LABEL, type Card, type Kind } from "./types";

const LOOK: Record<Kind, { bg: string; ink: string; soft: string }> = {
  habit: { bg: "#FFD166", ink: "#161B22", soft: "rgba(16,34,29,0.09)" },
  swap: { bg: "#8FD3BF", ink: "#161B22", soft: "rgba(16,34,29,0.09)" },
  win: { bg: "#D9452B", ink: "#FFFFFF", soft: "rgba(255,255,255,0.14)" },
  fact: { bg: "#1D2A4D", ink: "#FFFFFF", soft: "rgba(255,255,255,0.12)" },
  challenge: { bg: "#161B22", ink: "#FFFFFF", soft: "rgba(255,255,255,0.12)" },
  check: { bg: "#FFFFFF", ink: "#161B22", soft: "rgba(16,34,29,0.07)" },
};

/**
 * A card as a picture, for sharing or saving. Only the tip and why it works:
 * never the "picked for you" line or anything else about the person.
 * "post": 1080×1350 (WhatsApp, Instagram). "og": 1200×630 (link previews).
 */
export async function cardImage(c: Pick<Card, "kind" | "topic" | "title" | "body" | "why">, format: "post" | "og" = "post") {
  const og = format === "og";
  const W = og ? 1200 : 1080, H = og ? 630 : 1350;
  const s = og ? 0.62 : 1;
  const look = LOOK[c.kind];
  const titleSize = (c.title.length > 45 ? 76 : c.title.length > 28 ? 88 : 100) * s;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", background: "#161B22", padding: 56 * s, fontFamily: "Inter" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: look.bg, color: look.ink, borderRadius: 56 * s, padding: `${64 * s}px ${68 * s}px` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", background: look.soft, borderRadius: 999, padding: `${12 * s}px ${26 * s}px`, fontSize: 28 * s, fontWeight: 600, letterSpacing: 2 * s, textTransform: "uppercase" }}>{KIND_LABEL[c.kind]}</div>
            <div style={{ display: "flex", fontSize: 28 * s, fontWeight: 600, opacity: 0.7 }}>{TOPIC_LABEL[c.topic]}</div>
          </div>
          <div style={{ display: "flex", marginTop: 56 * s, fontFamily: "Bricolage", fontWeight: 700, fontSize: titleSize, lineHeight: 1.04, letterSpacing: -1.5 * s }}>{c.title}</div>
          <div style={{ display: "flex", marginTop: 32 * s, fontSize: (og ? 34 : 40) * s, fontWeight: 500, lineHeight: 1.4, opacity: 0.92 }}>{c.body}</div>
          {!og && (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 44 * s, paddingTop: 36 * s, borderTop: `2px solid ${look.ink === "#FFFFFF" ? "rgba(255,255,255,0.2)" : "rgba(16,34,29,0.15)"}` }}>
              <div style={{ display: "flex", fontSize: 26 * s, fontWeight: 600, letterSpacing: 2.5 * s, textTransform: "uppercase", opacity: 0.6 }}>Why it works</div>
              <div style={{ display: "flex", marginTop: 12 * s, fontSize: 36 * s, fontWeight: 500, lineHeight: 1.4, opacity: 0.92 }}>{c.why}</div>
            </div>
          )}
          <div style={{ display: "flex", marginTop: "auto", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 700, fontSize: 40 * s }}>{site.appName}</div>
            <div style={{ display: "flex", fontSize: 28 * s, fontWeight: 600, opacity: 0.7 }}>{site.siteUrl.replace(/^https?:\/\//, "")}</div>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await loadFonts() },
  );
}
