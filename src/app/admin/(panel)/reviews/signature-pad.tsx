"use client";
import { useEffect, useRef, useState } from "react";
import { SubmitButton } from "@/components/buttons";
import { doctorSignatureAction } from "../../actions";
import { aBtn, aBtnQuiet } from "../../ui";

const W = 600, H = 220;

/** Crop to the ink, scale to fit 600x200 and return a PNG data URL (transparent background). */
function exportInk(src: HTMLCanvasElement): string {
  const ctx = src.getContext("2d")!;
  const { width, height } = src;
  const px = ctx.getImageData(0, 0, width, height).data;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (px[(y * width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return "";
  const pad = 6;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(width - 1, x1 + pad); y1 = Math.min(height - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const k = Math.min(1, 600 / cw, 200 / ch);
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(cw * k)); out.height = Math.max(1, Math.round(ch * k));
  out.getContext("2d")!.drawImage(src, x0, y0, cw, ch, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

/** Draw a signature with a finger or mouse, or upload a photo of one (white paper turns see-through). */
export function SignaturePad({ id, name, has }: { id: string; name: string; has: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const c = ref.current!;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * ratio; c.height = H * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0b1f3a"; ctx.lineWidth = 3;
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true; last.current = pos(e);
    const ctx = ref.current!.getContext("2d")!;
    const [x, y] = last.current;
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fillStyle = "#0b1f3a"; ctx.fill();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const p = pos(e), ctx = ref.current!.getContext("2d")!;
    ctx.beginPath(); ctx.moveTo(...last.current); ctx.lineTo(...p); ctx.stroke();
    last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false; last.current = null;
    setValue(exportInk(ref.current!)); setNote("");
  };
  const clear = () => {
    const c = ref.current!;
    c.getContext("2d")!.clearRect(0, 0, W, H);
    setValue(""); setNote("");
  };
  const upload = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = ref.current!, ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, W, H);
      const k = Math.min((W - 20) / img.width, (H - 20) / img.height);
      const w = img.width * k, h = img.height * k;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      // Paper to see-through: light pixels vanish, dark ink stays (as dark blue-black).
      const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const lum = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        const ink = lum < 150 ? 255 : lum > 200 ? 0 : Math.round(((200 - lum) / 50) * 255);
        p[i] = 11; p[i + 1] = 31; p[i + 2] = 58; p[i + 3] = Math.min(p[i + 3], ink);
      }
      ctx.putImageData(d, 0, 0);
      URL.revokeObjectURL(url);
      const v = exportInk(c);
      setValue(v);
      setNote(v ? "Photo added. Check it looks right, then save." : "We couldn't find a signature in that photo. Use dark ink on white paper.");
    };
    img.onerror = () => { URL.revokeObjectURL(url); setNote("That file isn't a picture we can read."); };
    img.src = url;
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">Sign in the box with a finger or mouse, or upload a photo of {name}&rsquo;s signature on white paper.</p>
      <canvas
        ref={ref}
        aria-label={`Signature box for ${name}`}
        className="aspect-[600/220] w-full touch-none rounded-xl border-2 border-dashed border-line bg-white"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
      />
      {note && <p className="text-sm font-semibold text-muted" role="status">{note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={clear} className={aBtnQuiet}>Clear</button>
        <label className={`${aBtnQuiet} cursor-pointer`}>
          Upload photo
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <form action={doctorSignatureAction} className="ml-auto">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="signature" value={value} />
          <SubmitButton className={aBtn} disabled={!value}>Save signature</SubmitButton>
        </form>
      </div>
      {has && (
        <form action={doctorSignatureAction}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="remove" value="1" />
          <SubmitButton className="text-sm font-semibold text-act-text underline">Remove signature</SubmitButton>
        </form>
      )}
    </div>
  );
}
