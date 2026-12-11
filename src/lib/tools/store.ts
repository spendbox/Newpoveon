"use client";
/**
 * Tool data is kept on this phone (localStorage), so tools work without an account. When signed in
 * it is also kept in the account (see useToolState). Keys: "poveon.tool.<slug>.v1" for the person
 * themselves, "poveon.tool.<slug>.<personId>.v1" for someone they look after.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePerson } from "./person-context";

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
 * State that survives a refresh, kept per person the tool is being used for. Signed out, it lives on
 * this phone. Signed in, it is also kept in the account (so it follows them to any phone); anything
 * saved on the phone before signing in is moved into the account the first time.
 * `ready` is false until the saved value has been read, so screens can avoid flashing the empty state.
 */
export function useToolState<T>(slug: string, initial: T) {
  const ctx = usePerson();
  const pid = ctx?.person.id ?? "me";
  const account = !!ctx?.signedIn;
  const localKey = pid === "me" ? slug : `${slug}.${pid}`;
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const saved = useRef<string | null>(null);
  useEffect(() => {
    let live = true;
    const local = readTool<T>(localKey);
    const use = (v: T | null) => {
      const next = v !== null ? ({ ...initial, ...v } as T) : initial;
      saved.current = JSON.stringify(next);
      setValue(next);
      setReady(true);
    };
    if (!account) {
      use(local);
      return;
    }
    fetch(`/api/tools/data?tool=${encodeURIComponent(slug)}&person=${encodeURIComponent(pid)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((res: { data: T | null } | null) => {
        if (!live) return;
        const remote = res?.data ?? null;
        if (res && remote === null && local !== null) putTool(slug, pid, local); // first time signed in: move it into the account
        use(remote ?? local);
      });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per tool and person
  }, [localKey, account]);
  useEffect(() => {
    if (!ready) return;
    const text = JSON.stringify(value);
    if (text === saved.current) return;
    saved.current = text;
    writeTool(localKey, value);
    if (!account) return;
    const t = setTimeout(() => putTool(slug, pid, value), 600);
    return () => clearTimeout(t);
  }, [slug, pid, localKey, account, value, ready]);
  const reset = useCallback(() => { clearTool(localKey); setValue(initial); }, [localKey, initial]);
  return [value, setValue, ready, reset] as const;
}

function putTool(tool: string, person: string, data: unknown) {
  fetch("/api/tools/data", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ tool, person, data }), keepalive: true }).catch(() => {});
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
