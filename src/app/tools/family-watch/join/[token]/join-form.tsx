"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/buttons";

export function JoinForm({ token }: { token: string }) {
  const [me, setMe] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex flex-col gap-4">
      <label className="text-sm font-semibold">Your name (shown to the family)<input value={me} onChange={(e) => setMe(e.target.value)} maxLength={40} placeholder="e.g. Tunde" className="mt-1.5 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[16px]" /></label>
      {err && <p role="alert" className="text-[14px] text-act-text">{err}</p>}
      <Button icon="check" disabled={!me.trim()} onClick={async () => {
        const res = await fetch("/api/tools/family-watch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "join", token, me }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { setErr(j.error ?? "Something went wrong."); return; }
        router.push("/tools/family-watch");
      }}>Join</Button>
    </div>
  );
}
