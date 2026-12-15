import QRCode from "qrcode";

/** A QR code drawn as plain SVG (no image files, always sharp). */
export function QrCode({ text, id, className = "", label }: { text: string; id?: string; className?: string; label: string }) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = q.modules.size;
  const pad = 2;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.modules.get(y, x)) d += `M${x + pad} ${y + pad}h1v1h-1z`;
  const size = n + pad * 2;
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label={label} className={className}>
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#161b22" />
    </svg>
  );
}
