/**
 * The temporary Christmas look for the landing page: soft falling snow, a string of lights on the
 * first photo and a "Season's greetings" chip. It switches itself off at midnight on 1 January 2027
 * (Lagos time), so the page goes back to normal with nobody needing to change anything.
 */

/** Christmas look from 1 December 2026 until midnight on 1 January 2027, Lagos time. */
export function isFestive(now: Date = new Date()): boolean {
  const t = now.getTime();
  return t >= Date.parse("2026-12-01T00:00:00+01:00") && t < Date.parse("2027-01-01T00:00:00+01:00");
}

// Fixed positions (not random), so the page looks the same each time.
const FLAKES = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 5 + ((i * 7) % 6),
  delay: -((i * 1.7) % 12),
  dur: 11 + ((i * 3) % 9),
  drift: i % 2 ? 18 : -18,
  op: 0.55 + ((i * 13) % 40) / 100,
}));

/** Gentle snow over the page. Taps go straight through it; it stays still for people who turn motion off. */
export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[35] overflow-hidden motion-reduce:hidden">
      {FLAKES.map((f, i) => (
        <span key={i} className="pv-snow absolute -top-4 rounded-full bg-[radial-gradient(circle,#fff_35%,#B9D7E8_100%)] shadow-[0_1px_4px_rgb(60_110_140/0.35)]"
          style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--drift" as string]: `${f.drift}px` }} />
      ))}
    </div>
  );
}

const BULBS = ["#E5484D", "#FFD166", "#2BB07F", "#4AA3FF", "#FF8A3D"];

/** A string of twinkling lights along the top of a photo. */
export function Lights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12">
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d="M-5 6 Q 50 30 100 8 T 200 8 T 300 8 T 405 6" fill="none" stroke="#1F3A33" strokeWidth="1.6" opacity=".7" /></svg>
      {Array.from({ length: 11 }, (_, i) => {
        const x = 4 + i * 9.2;
        const y = 6 + Math.abs(Math.sin((x / 100) * Math.PI * 4)) * 13; // rides the wire
        return <span key={i} className="pv-bulb absolute h-3 w-2.5 -translate-x-1/2 rounded-b-full rounded-t-[40%]" style={{ left: `${x}%`, top: `${y}px`, background: BULBS[i % BULBS.length], color: BULBS[i % BULBS.length], animationDelay: `${(i % 4) * 0.45}s` }} />;
      })}
    </div>
  );
}

/** "Season's greetings" chip for the top of the first page. */
export function FestiveChip() {
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#B4232A] py-1.5 pr-3.5 pl-2 text-[12.5px] font-bold text-white shadow-[0_8px_20px_-12px_rgb(180_35_42/0.8)]">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M12 2l1.2 2.5 2.7.3-2 1.9.5 2.7L12 8.1 9.6 9.4l.5-2.7-2-1.9 2.7-.3z" fill="#FFD166" /><path d="M12 9l4 5h-2l3.5 4.5H6.5L10 14H8z" fill="#3FD39B" /><rect x="11" y="18.5" width="2" height="3" rx=".5" fill="#F3C99B" /></svg>
      Season&apos;s greetings from Poveon
    </p>
  );
}
