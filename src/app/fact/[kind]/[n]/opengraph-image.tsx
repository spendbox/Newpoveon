import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { loadFonts } from "@/lib/share/card";
import { factWords, parseFact } from "@/lib/share/facts";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A fun fact from the Poveon Health Check";

const C = { ink: "#161B22", primary: "#136F58", mint: "#8FD3BF", sun: "#FFD166", coral: "#FF6B4A" };
const BG: Record<string, string> = { days: "#FFD166", beats: "#D9452B", sleep: "#1D2A4D", breaths: "#8FD3BF" };
const LIGHT: Record<string, boolean> = { days: false, beats: true, sleep: true, breaths: false };

/** The link preview for a shared fun fact: big number, the chapter's colour, and the Poveon name. */
export default async function Image({ params }: { params: Promise<{ kind: string; n: string }> }) {
  const { kind, n } = await params;
  const f = parseFact(kind, n);
  const w = f ? factWords(f.kind, f.n) : { before: "Find out", big: "your numbers", after: "on Poveon", ask: "" };
  const light = f ? LIGHT[f.kind] : true;
  const ink = light ? "#FFFFFF" : C.ink;
  const big = w.big.length > 13 ? 96 : w.big.length > 9 ? 120 : 150;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 90px", background: f ? BG[f.kind] : C.primary, color: ink, fontFamily: "Inter", position: "relative" }}>
        <div style={{ position: "absolute", top: -140, right: -120, width: 460, height: 460, borderRadius: 999, background: light ? "rgba(255,255,255,0.08)" : "rgba(16,34,29,0.07)" }} />
        <div style={{ position: "absolute", top: 56, left: 90, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: light ? "#FFFFFF" : C.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={light ? C.primary : "#FFFFFF"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2-5 4 10 2-5h6" /></svg>
          </div>
          <div style={{ fontFamily: "Bricolage", fontWeight: 700, fontSize: 34 }}>{site.appName}</div>
        </div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 600, opacity: 0.9 }}>{w.before}</div>
        <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 700, fontSize: big, lineHeight: 1.05, letterSpacing: -3, margin: "8px 0" }}>{w.big}</div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 600, opacity: 0.9 }}>{w.after}</div>
        <div style={{ position: "absolute", bottom: 56, left: 90, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", background: light ? "#FFFFFF" : C.ink, color: light ? C.ink : "#FFFFFF", borderRadius: 999, padding: "16px 34px", fontSize: 28, fontWeight: 600 }}>Find out yours</div>
          <div style={{ fontSize: 28, fontWeight: 500, opacity: 0.85 }}>{site.siteUrl.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts() },
  );
}
