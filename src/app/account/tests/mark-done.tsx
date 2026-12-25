"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Icon } from "@/components/icons";
import { markTestAction, toggleTaskAction } from "../checklist-actions";
import { lagosDay } from "@/lib/plan/engine";

/** "I've done this": ticks a test off here and on the Home checklist. */
export function MarkDone({ testRef, taskId, title, done = false }: { testRef?: string; taskId?: string; title: string; done?: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const click = () => start(async () => {
    const ok = taskId ? await toggleTaskAction(taskId, lagosDay(), !done) : await markTestAction(testRef!, title, !done);
    if (ok) router.refresh();
  });
  return (
    <button type="button" onClick={click} disabled={busy}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold disabled:opacity-60 ${done ? "text-muted hover:text-ink" : "border border-line-strong hover:bg-surface-2"}`}>
      <Icon name={done ? "refresh" : "check"} size={16} strokeWidth={2.4} />{done ? "Not done yet" : "I've done this"}
    </button>
  );
}
