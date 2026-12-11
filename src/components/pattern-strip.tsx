/**
 * A band of simple shapes inspired by adire and Ankara cloth: diamonds, dots, half-suns and zigzags
 * in Poveon's colours. Drawn once as an SVG tile and repeated, so it stays crisp and light.
 * It drifts slowly sideways (one tile, then loops), and stays still for reduced motion.
 */
export function PatternStrip({ className = "", height = 40 }: { className?: string; height?: number }) {
  const id = "pv-adire";
  return (
    <div className={`w-full overflow-hidden ${className}`} aria-hidden="true">
      <svg width="100%" height={height} xmlns="http://www.w3.org/2000/svg" className="pv-drift block" style={{ width: "calc(100% + 160px)" }}>
        <defs>
          <pattern id={id} width="160" height="40" patternUnits="userSpaceOnUse">
            <rect width="160" height="40" fill="#161B22" />
            {/* sun diamond */}
            <path d="M20 4 36 20 20 36 4 20Z" fill="#FFD166" />
            <path d="M20 12 28 20 20 28 12 20Z" fill="#161B22" />
            <circle cx="20" cy="20" r="3" fill="#D9452B" />
            {/* zigzag */}
            <path d="M44 28 52 12 60 28 68 12 76 28" fill="none" stroke="#8FD3BF" strokeWidth="3.5" strokeLinejoin="round" />
            {/* half suns */}
            <path d="M84 40a16 16 0 0 1 32 0Z" fill="#D9452B" />
            <path d="M92 40a8 8 0 0 1 16 0Z" fill="#FFD166" />
            <path d="M84 0a16 16 0 0 0 32 0Z" fill="#8FD3BF" opacity=".9" />
            {/* dots */}
            <circle cx="130" cy="12" r="3.5" fill="#FFD166" />
            <circle cx="142" cy="20" r="3.5" fill="#FFD166" />
            <circle cx="130" cy="28" r="3.5" fill="#FFD166" />
            <circle cx="154" cy="20" r="3.5" fill="#8FD3BF" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
