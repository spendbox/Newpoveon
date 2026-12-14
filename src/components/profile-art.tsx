/**
 * Profile illustrations people can pick from: friendly flat faces, drawn here as small SVGs.
 * A person's choice is stored as one of these ids (see PROFILE_ART). Anything unknown shows nothing,
 * so the caller falls back to initials.
 */
type Style = "short" | "afro" | "long" | "braids" | "gele" | "cap" | "beard" | "bun" | "glasses" | "curls" | "fade" | "scarf";
interface Art { id: string; label: string; bg: string; skin: string; hair: string; cloth: string; style: Style }

export const PROFILE_ART: Art[] = [
  { id: "p1", label: "Sunny", bg: "#FFD166", skin: "#8D5A3B", hair: "#1B1B1F", cloth: "#1D2A4D", style: "short" },
  { id: "p2", label: "Leaf", bg: "#8FD3BF", skin: "#6B3F26", hair: "#1B1B1F", cloth: "#3FA88A", style: "afro" },
  { id: "p3", label: "Coral", bg: "#F4A28C", skin: "#A56A47", hair: "#2A1A12", cloth: "#D9452B", style: "long" },
  { id: "p4", label: "Plum", bg: "#C9BDF7", skin: "#5C3420", hair: "#1B1B1F", cloth: "#7C6CF0", style: "braids" },
  { id: "p5", label: "Gele", bg: "#FFE3A3", skin: "#7A4A30", hair: "#E8523A", cloth: "#B23A1E", style: "gele" },
  { id: "p6", label: "Sky", bg: "#BFD8F7", skin: "#C48A62", hair: "#2A1A12", cloth: "#2F5FA8", style: "cap" },
  { id: "p7", label: "Elder", bg: "#DDE7D2", skin: "#8D5A3B", hair: "#9AA0A6", cloth: "#4B6B3A", style: "beard" },
  { id: "p8", label: "Rose", bg: "#F7C6D4", skin: "#E0AC84", hair: "#3A2418", cloth: "#C2417A", style: "bun" },
  { id: "p9", label: "Wise", bg: "#FFC9A8", skin: "#5C3420", hair: "#1B1B1F", cloth: "#161B22", style: "glasses" },
  { id: "p10", label: "Bounce", bg: "#A8E0D0", skin: "#7A4A30", hair: "#1B1B1F", cloth: "#F2A93B", style: "curls" },
  { id: "p11", label: "Sharp", bg: "#D6D9E0", skin: "#6B3F26", hair: "#1B1B1F", cloth: "#E8523A", style: "fade" },
  { id: "p12", label: "Wrap", bg: "#CDEBC8", skin: "#A56A47", hair: "#3FA88A", cloth: "#2E7D5B", style: "scarf" },
];

export const profileArtIds = PROFILE_ART.map((a) => a.id);
export const cleanProfileArt = (s: unknown): string | null => (typeof s === "string" && profileArtIds.includes(s) ? s : null);

function hair(a: Art) {
  const h = a.hair;
  switch (a.style) {
    case "short": return <path d="M19 30c0-11 6-17 13-17s13 6 13 17c-3-5-8-7-13-7s-10 2-13 7z" fill={h} />;
    case "afro": return <circle cx="32" cy="24" r="17" fill={h} />;
    case "long": return <path d="M17 34c-2-14 4-22 15-22s17 8 15 22c0 6-1 11-3 14l-4-14H24l-4 14c-2-3-3-8-3-14z" fill={h} />;
    case "braids": return <g fill={h}><path d="M18 30c0-11 6-17 14-17s14 6 14 17c-3-5-8-7-14-7s-11 2-14 7z" /><rect x="14" y="28" width="4" height="22" rx="2" /><rect x="46" y="28" width="4" height="22" rx="2" /><rect x="19" y="30" width="3" height="16" rx="1.5" /><rect x="42" y="30" width="3" height="16" rx="1.5" /></g>;
    case "gele": return <g fill={h}><path d="M16 28c0-10 7-14 16-14s16 4 16 14c-4-4-10-5-16-5s-12 1-16 5z" /><path d="M40 12c6-4 12-2 12 3-4 0-8 1-12 3z" /></g>;
    case "cap": return <g><path d="M19 28c0-10 6-15 13-15s13 5 13 15z" fill={a.cloth} /><rect x="30" y="26" width="20" height="4" rx="2" fill={a.cloth} /></g>;
    case "beard": return <g fill={h}><path d="M20 32c0-8 5-12 12-12s12 4 12 12c-3-3-7-4-12-4s-9 1-12 4z" opacity=".55" /><path d="M20 34c0 9 5 15 12 15s12-6 12-15c-3 4-7 6-12 6s-9-2-12-6z" /></g>;
    case "bun": return <g fill={h}><circle cx="32" cy="10" r="6" /><path d="M19 30c0-11 6-16 13-16s13 5 13 16c-3-5-8-7-13-7s-10 2-13 7z" /></g>;
    case "glasses": return <g><path d="M19 30c0-11 6-17 13-17s13 6 13 17c-3-5-8-7-13-7s-10 2-13 7z" fill={h} /><g fill="none" stroke="#161B22" strokeWidth="1.6"><circle cx="26" cy="35" r="4.2" /><circle cx="38" cy="35" r="4.2" /><path d="M30.2 35h3.6" /></g></g>;
    case "curls": return <g fill={h}>{[[21, 22], [28, 17], [36, 17], [43, 22], [19, 29], [45, 29]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6" />)}</g>;
    case "fade": return <path d="M21 29c0-9 5-13 11-13s11 4 11 13c-3-3-7-4-11-4s-8 1-11 4z" fill={h} />;
    case "scarf": return <g fill={h}><path d="M17 33c-1-13 5-20 15-20s16 7 15 20c-2-4-3-6-5-8-4 2-12 2-16 0-2 2-3 4-9 8z" /><path d="M20 38c2 8 6 12 12 12s10-4 12-12c-3 3-6 4-12 4s-9-1-12-4z" opacity=".9" /></g>;
  }
}

export function ProfileArt({ id, size = 48, className = "" }: { id: string; size?: number; className?: string }) {
  const a = PROFILE_ART.find((x) => x.id === id);
  if (!a) return null;
  const behind = a.style === "afro" || a.style === "long" || a.style === "braids" || a.style === "curls" || a.style === "scarf";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 rounded-full ${className}`} role="img" aria-label={a.label}>
      <rect width="64" height="64" fill={a.bg} />
      <path d="M8 64c0-12 10-17 24-17s24 5 24 17z" fill={a.cloth} />
      <rect x="27" y="40" width="10" height="9" rx="3" fill={a.skin} />
      {behind && hair(a)}
      <ellipse cx="32" cy="32" rx="12" ry="13.5" fill={a.skin} />
      {!behind && hair(a)}
      {a.style === "scarf" && <path d="M20 31c2-6 7-8 12-8s10 2 12 8c-4-3-8-4-12-4s-8 1-12 4z" fill={a.hair} />}
      <circle cx="27" cy="33" r="1.5" fill="#161B22" /><circle cx="37" cy="33" r="1.5" fill="#161B22" />
      <path d="M27.5 39c2.5 2.4 6.5 2.4 9 0" fill="none" stroke="#161B22" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Choose one. Plain radio buttons, so it works in any form. */
export function ArtPicker({ value, name = "art" }: { value?: string | null; name?: string }) {
  return (
    <fieldset>
      <legend className="sr-only">Choose your picture</legend>
      <div className="grid grid-cols-4 gap-3">
        {PROFILE_ART.map((a) => (
          <label key={a.id} className="cursor-pointer">
            <input type="radio" name={name} value={a.id} defaultChecked={a.id === value} className="peer sr-only" />
            <span className="flex flex-col items-center gap-1 rounded-2xl p-1.5 peer-checked:bg-primary-soft peer-checked:shadow-[0_0_0_2px_var(--color-primary)] peer-focus-visible:outline peer-focus-visible:outline-2">
              <ProfileArt id={a.id} size={64} />
              <span className="text-[12px] text-muted">{a.label}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
