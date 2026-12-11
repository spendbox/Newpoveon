import "server-only";
import { ImageResponse } from "next/og";
import { ICON_PATHS, type IconName } from "@/components/icons";
import { site } from "@/config/site";
import { loadFonts } from "@/lib/share/card";
import { CARD_STATS, type BodyNumbers, type StatKey } from ".";

const TONE: Partial<Record<StatKey, { bg: string; ink: string; icon: IconName }>> = {
  breaths: { bg: "#8FD3BF", ink: "#161B22", icon: "lungs" },
  walked: { bg: "#FFD166", ink: "#161B22", icon: "walk" },
  blood: { bg: "#D9452B", ink: "#FFFFFF", icon: "drop" },
  sleep: { bg: "#1D2A4D", ink: "#FFFFFF", icon: "moon" },
  blinks: { bg: "#FFFFFF", ink: "#161B22", icon: "eye" },
  moons: { bg: "rgba(255,255,255,0.10)", ink: "#FFFFFF", icon: "sun" },
};

function Glyph({ name, size, color }: { name: IconName; size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth={(2.4 * 40) / 18} strokeLinecap="round" strokeLinejoin="round">
      {ICON_PATHS[name]}
    </svg>
  );
}

/**
 * The shareable "body in numbers" card. Story (1080×1920) or feed (1080×1350, 4:5, the tallest Instagram and Facebook show in the feed).
 * Shows an optional first name and the lifetime figures. Never the person's age.
 */
export async function numbersImage({ n, name, shape }: { n: BodyNumbers; name: string | null; shape: "story" | "feed" }) {
  const story = shape === "story";
  const W = 1080, H = story ? 1920 : 1350, pad = 72;
  const stats = CARD_STATS.map((k) => n.stats.find((s) => s.key === k)!).slice(0, story ? 6 : 4);
  const [num, unit] = n.beatsText.split(" ");
  const host = site.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", padding: pad, color: "#FFFFFF", fontFamily: "Inter",
        background: "radial-gradient(circle at 92% 0%, rgba(217,69,43,0.45) 0%, rgba(14,42,36,0) 42%), radial-gradient(circle at 0% 100%, rgba(143,211,191,0.22) 0%, rgba(14,42,36,0) 40%), #161B22" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontFamily: "Bricolage", fontSize: 54, fontWeight: 700, letterSpacing: -1 }}>{site.appName.toLowerCase()}</div>
          {name && <div style={{ display: "flex", background: "rgba(255,255,255,0.12)", borderRadius: 999, padding: "14px 32px", fontSize: 36, fontWeight: 600 }}>{name}</div>}
        </div>

        <div style={{ display: "flex", marginTop: story ? 100 : 40, fontSize: 40, flexShrink: 0, fontWeight: 600, color: "#8FD3BF" }}>My heart has beaten about</div>
        <div style={{ display: "flex", flexShrink: 0, fontFamily: "Bricolage", fontWeight: 700, fontSize: 158, lineHeight: 1, letterSpacing: -5, marginTop: 6 }}>
          <span>{num}</span><span style={{ color: "#FFD166", marginLeft: 30 }}>{unit}</span>
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 44, fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>times, and it&apos;s still going.</div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: story ? 70 : 40 }}>
          {stats.map((s) => {
            const t = TONE[s.key]!;
            return (
              <div key={s.key} style={{ display: "flex", flexDirection: "column", width: (W - pad * 2 - 24) / 2, minHeight: story ? 340 : 300, borderRadius: 48, padding: story ? 36 : 32, background: t.bg, color: t.ink }}>
                <Glyph name={t.icon} size={story ? 54 : 46} color={t.ink} />
                <div style={{ display: "flex", marginTop: story ? 22 : 16, fontFamily: "Bricolage", fontWeight: 700, fontSize: story ? 64 : 56, lineHeight: 1.02, letterSpacing: -1 }}>{s.big}</div>
                <div style={{ display: "flex", marginTop: 14, fontSize: story ? 34 : 31, fontWeight: 500, lineHeight: 1.2, opacity: 0.85 }}>{s.small}</div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", paddingTop: 28 }}>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 36, fontSize: 36, fontWeight: 500, color: "rgba(255,255,255,0.7)" }}>
            What are your numbers?<span style={{ color: "#FFFFFF", fontWeight: 600, marginLeft: 12 }}>{host}/numbers</span>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await loadFonts(), headers: { "cache-control": "public, max-age=3600" } },
  );
}
