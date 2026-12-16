"use client";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Turn } from "@/lib/pove-call/util";

/**
 * Keeps a call with Dr. Pove going while the patient moves around the app. The call lives here, in the
 * outer frame of every page, instead of inside the call page, so going to another page doesn't hang
 * up. Minimised, it shows as a small bar at the top of the screen.
 */
/** `base`: where the call pages live: /account/dr-pove, or /talk for a guest (no account yet). */
export interface CallSession { id: string; initial: Turn[]; secondsLeft: number; voice: boolean; base?: string }
interface Ctx { session: CallSession | null; minimized: boolean; open: (s: CallSession) => void; setMinimized: (m: boolean) => void; close: () => void }

const CallCtx = createContext<Ctx | null>(null);
export const usePoveCall = () => useContext(CallCtx);

// Only loaded once someone opens a call, so other pages stay light.
const ActiveCall = dynamic(() => import("./active-call").then((m) => m.ActiveCall), { ssr: false });

export function PoveCallProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CallSession | null>(null);
  const [minimized, setMinimized] = useState(false);
  const open = useCallback((s: CallSession) => {
    setSession((cur) => (cur?.id === s.id ? cur : s));
    setMinimized(false);
  }, []);
  const close = useCallback(() => { setSession(null); setMinimized(false); }, []);
  const value = useMemo(() => ({ session, minimized, open, setMinimized, close }), [session, minimized, open, close]);
  return (
    <CallCtx.Provider value={value}>
      {children}
      {session && <ActiveCall key={session.id} session={session} minimized={minimized} setMinimized={setMinimized} close={close} />}
    </CallCtx.Provider>
  );
}
