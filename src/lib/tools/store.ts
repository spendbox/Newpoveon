"use client";
/**
 * Tool data is kept on this phone (localStorage), so tools work without an account and nothing
 * leaves the device unless the person sends it. One key per tool: "poveon.tool.<slug>.v1".
 */
import { useCallback, useEffect, useRef, useState } from "react";

const key = (slug: string) => `poveon.tool.${slug}.v1`;

export function readTool<T>(slug: string): T | null {
  try {
    const raw = window.localStorage.getItem(key(slug));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeTool(slug: string, value: unknown) {
  try {
    window.localStorage.setItem(key(slug), JSON.stringify(value));
  } catch {
    /* private mode or storage full: the tool still works for this visit */
  }
}

export function clearTool(slug: string) {
  try {
    window.localStorage.removeItem(key(slug));
  } catch {}
}

/**
 * State that survives a refresh. `ready` is false until the saved value has been read, so screens
 * can avoid flashing the empty state.
 */
export function useToolState<T>(slug: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    const saved = readTool<T>(slug);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved data after mount (not available on the server)
    if (saved !== null) setValue({ ...initial, ...saved } as T);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per tool
  }, [slug]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (ready) writeTool(slug, value);
  }, [slug, value, ready]);
  const reset = useCallback(() => { clearTool(slug); setValue(initial); }, [slug, initial]);
  return [value, setValue, ready, reset] as const;
}

/** Today's date in Lagos as YYYY-MM-DD (tools count days the way people live them). */
export function today(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Whole days from a to b (YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

export function addDays(day: string, n: number): string {
  const d = new Date(Date.parse(day + "T00:00:00Z") + n * 86400000);
  return d.toISOString().slice(0, 10);
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
