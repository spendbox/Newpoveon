"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { HoldButton } from "@/components/motion";
import { deleteCallsAction } from "./actions";

/** A bin button on a past call. Asks once, then deletes. */
export function DeleteCall({ id, label }: { id: string | "all"; label: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const [busy, start] = useTransition();
  const all = id === "all";
  const go = () => start(async () => {
    const r = await deleteCallsAction(id);
    if (!r.ok) { setErr(r.error ?? "Couldn't delete."); return; }
    setAsk(false); setGone(true);
    setTimeout(() => router.refresh(), all ? 2500 : 1800);
  });
  if (gone) {
    return (
      <p role="status" className={`flex items-start gap-2 rounded-[var(--radius-lg)] bg-good-bg p-3 text-[14px] font-semibold text-good-text ${all ? "" : "w-full"}`}>
        <Icon name="check" size={16} strokeWidth={2.6} className="mt-0.5 shrink-0" />
        {all ? "Deleted. Dr. Pove has forgotten all those calls, and what they added to your Home page is gone." : "Deleted. Dr. Pove has forgotten this call, and what it added to your Home page is gone."}
      </p>
    );
  }
  if (!ask) {
    return all
      ? <button type="button" onClick={() => setAsk(true)} className="inline-flex min-h-[44px] items-center gap-1.5 text-[14.5px] font-semibold text-act-text hover:underline"><Icon name="trash" size={16} strokeWidth={2.2} />Delete all past calls</button>
      : <button type="button" onClick={() => setAsk(true)} aria-label={`Delete ${label}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-act-bg hover:text-act-text"><Icon name="trash" size={18} strokeWidth={2.2} /></button>;
  }
  return (
    <div role="alertdialog" aria-label="Delete this call?" className={`flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] bg-act-bg p-3 text-act-text ${all ? "" : "w-full"}`}>
      <span className="min-w-0 flex-1 basis-full text-[14px] leading-snug">
        <b className="block font-bold">{all ? "Delete every past call?" : "Delete this call?"}</b>
        Everything tied to {all ? "them" : "it"} is wiped for good: what was said, the summary, the checklist items and everyday cards {all ? "they" : "it"} added, and everything Dr. Pove learned from {all ? "them" : "it"}. He won&apos;t remember {all ? "them" : "it"}. This can&apos;t be undone.
      </span>
      <HoldButton onConfirm={go} disabled={busy} className="!min-h-[40px] !bg-white/70" doneLabel="Deleting…"><Icon name="trash" size={15} strokeWidth={2.4} />{busy ? "Deleting…" : "Hold to delete"}</HoldButton>
      <button type="button" onClick={() => setAsk(false)} className="min-h-[40px] rounded-full px-3 text-[14px] font-semibold">Keep</button>
      {err && <span className="w-full text-[13px]">{err}</span>}
    </div>
  );
}
