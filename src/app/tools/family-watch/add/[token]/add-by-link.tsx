"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Card } from "@/components/tools/ui";
import { ReadingForm, type ReadingInput } from "@/components/tools/reading-form";
import { statusWord, type WatchStatus } from "@/lib/tools/watch";

export function AddByLink({ token, name, tracks }: { token: string; name: string; tracks: string[] }) {
  const [who, setWho] = useState(name);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ status: WatchStatus; r: ReadingInput } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- remembered name, only readable after mount
  useEffect(() => { const s = localStorage.getItem("poveon.watch.who"); if (s) setWho(s); }, []);

  const send = async (r: ReadingInput) => {
    setBusy(true); setErr(null);
    try {
      localStorage.setItem("poveon.watch.who", who);
      const res = await fetch("/api/tools/family-watch/add", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, name: who, reading: r }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      setDone({ status: j.status, r });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  if (done) {
    const good = done.status === "good";
    const v = done.r.kind === "bp" ? `${done.r.sys}/${done.r.dia}` : `${done.r.sugar}`;
    return (
      <div className="flex flex-col gap-4 pt-4">
        <Card className={good ? "!bg-good-bg" : done.status === "check" ? "!bg-check-bg" : "!bg-act-bg"}>
          <p className="inline-flex items-center gap-1.5 text-[14px] font-bold"><Icon name={good ? "check" : "alert"} size={18} strokeWidth={2.6} />Sent to your family</p>
          <p className="tabular mt-3 font-display text-[50.5px] leading-none font-bold">{v}</p>
          <p className="mt-2 text-[16.5px] font-bold">{statusWord(done.status, done.r.kind, done.r.kind === "bp" ? done.r.sys : done.r.sugar)}</p>
          <p className="mt-2 text-[15px] leading-7">{good ? "Well done. Keep it up." : done.status === "check" ? "A little high. Rest, drink water and less salt today. Measure again tomorrow." : done.status === "act" ? "This is high. Your family has been told. Please see a doctor this week." : "This is very high. Sit and rest, then measure again. If you have chest pain, a bad headache, weakness or blurred vision, call 112 now."}</p>
          {done.status === "urgent" && <a href="tel:112" className="mt-4 flex min-h-[54px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-act-text text-[15.5px] font-semibold text-white"><Icon name="phone" size={20} strokeWidth={2} />Call 112</a>}
        </Card>
        <Button variant="secondary" onClick={() => setDone(null)}>Add another</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5 pt-2">
      <div><p className="text-[14px] font-semibold text-primary">Family Watch</p><h1 className="mt-1 text-[28.5px] leading-tight font-bold">Send your reading to the family</h1><p className="mt-1 text-[15px] text-muted">For {name}. Your children will see it.</p></div>
      <label className="text-sm font-semibold">Who is adding this?<input value={who} onChange={(e) => setWho(e.target.value)} maxLength={40} className="mt-1.5 h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15.5px]" /></label>
      <Card><ReadingForm tracks={tracks} onSubmit={send} busy={busy} />{err && <p role="alert" className="mt-2 text-[13px] text-act-text">{err}</p>}</Card>
      <p className="text-center text-[12.5px] text-subtle">Tip: add this page to your home screen so it&rsquo;s easy to find.</p>
    </div>
  );
}
