"use client";
import { useState } from "react";

/** Turns the "one card every 5 days" email on or off (stored as the plan's `reminders` setting). */
export function CardEmailToggle({ on }: { on: boolean }) {
  const [v, setV] = useState(on);
  const [err, setErr] = useState(false);
  async function flip() {
    const next = !v;
    setV(next);
    const r = await fetch("/api/plan/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reminders: next }) }).catch(() => null);
    if (!r?.ok) { setV(!next); setErr(true); } else setErr(false);
  }
  return (
    <div>
      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-medium">
        <input type="checkbox" className="h-5 w-5 accent-[#136F58]" checked={v} onChange={flip} />
        Email me one of my cards every 5 days
      </label>
      {err && <p className="text-sm text-act-text">That didn&apos;t save. Please try again.</p>}
    </div>
  );
}
