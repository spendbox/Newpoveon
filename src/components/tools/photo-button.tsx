"use client";
/** "Take a photo" button: shrinks the photo on the phone, sends it to /api/tools/read-photo, returns the numbers. */
import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Spinner } from "@/components/buttons";
import type { PhotoKind } from "@/lib/tools/read-photo";
import { features } from "@/config/site";

async function shrink(file: File, max = 1280): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}

const ERRORS: Record<string, string> = {
  not_configured: "Photo reading isn't switched on yet. Please type the numbers in.",
  unreadable: "We couldn't read that photo. Try again in good light, straight on, or type the numbers in.",
  too_many: "That's a lot of photos for now. Please type the numbers in, or try again in an hour.",
  busy: "We're busy right now. Try again in a minute, or type the numbers in.",
};

export function PhotoButton<T>({ kind, label, onResult, className = "" }: { kind: PhotoKind; label: string; onResult: (r: T) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/tools/read-photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, image: await shrink(f) }) });
      const j = await res.json().catch(() => ({ error: "failed" }));
      if (!res.ok) setErr(ERRORS[j.error] ?? "Something went wrong. Please type the numbers in.");
      else if (!j.result?.found) setErr(ERRORS.unreadable);
      else onResult(j.result as T);
    } catch {
      setErr("No connection. Please type the numbers in.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  if (!features.photoReading) return (
    <div className={className}>
      <div aria-disabled="true" className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-line-strong bg-surface-2 px-3 text-[14px] font-semibold text-subtle">
        <Icon name="camera" size={20} strokeWidth={2} />{label}<span className="shrink-0 whitespace-nowrap rounded-full bg-sun-soft px-2 py-0.5 text-[12px] text-check-text">Coming soon</span>
      </div>
    </div>
  );
  return (
    <div className={className}>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-primary bg-primary-soft px-4 text-[15px] font-semibold text-primary active:scale-[.98] disabled:opacity-70">
        {busy ? <><Spinner />Reading your photo…</> : <><Icon name="camera" size={20} strokeWidth={2} />{label}</>}
      </button>
      {err && <p role="alert" className="mt-2 text-[14px] leading-5 text-act-text">{err}</p>}
    </div>
  );
}
