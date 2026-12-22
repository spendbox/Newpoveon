import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { gameBySlug } from "@/lib/brain/games";
import { parseShare, shareWords } from "@/lib/brain/share";
import { loadFonts } from "@/lib/share/card";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A brain game score shared from Poveon";

/** The link preview for a shared brain game score: the big number, the game, and "can you beat it?". */
export default async function Image({ params }: { params: Promise<{ game: string; n: string }> }) {
  const { game, n } = await params;
  const s = parseShare(game, n);
  const w = s ? shareWords(s.game, s.n) : { before: "Test your", big: "brain", after: "on Poveon", ask: "", cta: "Play free" };
  const name = s ? gameBySlug(s.game).name : "Brain games";
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 90px", background: "#136F58", color: "#FFFFFF", fontFamily: "Inter", position: "relative" }}>
        <div style={{ position: "absolute", top: -150, right: -110, width: 480, height: 480, borderRadius: 999, background: "rgba(255,255,255,0.08)" }} />
        <div style={{ position: "absolute", bottom: -170, right: 160, width: 340, height: 340, borderRadius: 110, background: "rgba(143,211,191,0.18)", transform: "rotate(14deg)" }} />
        <div style={{ position: "absolute", top: 56, left: 90, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#136F58" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2-5 4 10 2-5h6" /></svg>
          </div>
          <div style={{ fontFamily: "Bricolage", fontWeight: 700, fontSize: 34 }}>{site.appName}</div>
          <div style={{ display: "flex", marginLeft: 10, background: "rgba(255,255,255,0.16)", borderRadius: 999, padding: "8px 20px", fontSize: 24, fontWeight: 600 }}>{name}</div>
        </div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 600, opacity: 0.9 }}>{w.before}</div>
        <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 700, fontSize: 190, lineHeight: 1, letterSpacing: -4, margin: "6px 0" }}>{w.big}</div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 600, opacity: 0.9 }}>{w.after}</div>
        <div style={{ position: "absolute", bottom: 56, left: 90, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", background: "#FFD166", color: "#161B22", borderRadius: 999, padding: "16px 34px", fontSize: 28, fontWeight: 600 }}>{w.cta}</div>
          <div style={{ fontSize: 28, fontWeight: 500, opacity: 0.85 }}>{site.siteUrl.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts() },
  );
}
