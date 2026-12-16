"use client";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
import { usePoveCall, type CallSession } from "@/components/pove-call/provider";

/** The call page hands the call to the app's outer frame, which keeps it going on other pages. */
export function CallLauncher(s: CallSession) {
  const ctx = usePoveCall();
  const open = ctx?.open;
  const latest = useRef(s);
  useEffect(() => { latest.current = s; });
  // Once per call: a page refresh mustn't reopen a call the patient minimised.
  useEffect(() => { open?.({ ...latest.current }); }, [open, s.id]);
  return (
    <div className="max-w-xl rounded-[var(--radius-xl)] bg-surface-2 p-6">
      <h1 className="text-xl font-bold">Your call with Dr. Pove is open</h1>
      <button type="button" onClick={() => ctx?.setMinimized(false)} className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-ink px-6 font-semibold text-white">
        <Icon name="phone" size={18} strokeWidth={2.2} /> Open the call
      </button>
    </div>
  );
}
