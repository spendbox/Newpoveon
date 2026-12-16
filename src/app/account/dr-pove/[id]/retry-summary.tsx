"use client";
import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { retrySummaryAction } from "./actions";

function Button({ failed }: { failed: boolean }) {
  const { pending } = useFormStatus();
  return (
    <>
      <p className="text-[15px] text-muted">{pending ? "Writing your summary and plan… this can take up to a minute." : failed ? "We couldn't write your summary just now. Your call is saved, so you can try again." : "Your call is saved. Let's write your summary and plan."}</p>
      <button disabled={pending} className="mt-3 inline-flex min-h-[48px] items-center rounded-full bg-ink px-6 font-semibold text-white disabled:opacity-60">{pending ? "Writing…" : failed ? "Try again" : "Write my summary"}</button>
    </>
  );
}

/** The summary wasn't written when the call ended (a slow moment, or the phone went to sleep): write it now, by itself the first time. */
export function RetrySummary({ id, base, failed }: { id: string; base: string; failed: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (!failed) form.current?.requestSubmit(); }, [failed]);
  return (
    <form ref={form} action={retrySummaryAction} className="mt-4 rounded-[var(--radius-lg)] bg-surface p-5">
      <input type="hidden" name="call" value={id} />
      <input type="hidden" name="back" value={base} />
      <Button failed={failed} />
    </form>
  );
}
