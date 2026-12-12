"use client";
/**
 * Answers are saved in the browser as people go, so a refresh doesn't lose progress.
 * Nothing here ever goes into a URL.
 */
import type { Answers } from "./questions";
import type { ChapterKey } from "./chapters";

const KEY = "hc.progress.v1";
const SAVED_KEY = "hc.saved.v1";

export interface Progress {
  answers: Answers;
  currentId: string | null;
  startedAt: string;
  finished: boolean;
  /** First name for the guide to use (only kept on this phone). "" = they skipped it. */
  name?: string;
  /** A random id for this attempt, for the anonymous drop-off report. */
  sessionId?: string;
  /** The section being answered right now, or null on the sections card. The check is answered one section at a time. */
  section?: ChapterKey | null;
}

function safeGet<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function safeSet(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or storage full: the check still works, it just won't survive a refresh */
  }
}

export const loadProgress = () => safeGet<Progress>(KEY);
export const saveProgress = (p: Progress) => safeSet(KEY, p);
export function clearProgress() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

/** After results are saved: the server id and a private owner token (to manage the share link). */
export interface SavedScreening {
  screeningId: string;
  ownerToken: string;
  email: string;
  phone?: string;
  name?: string;
  savedAt: string;
  /** The check has been paid for (results unlocked). */
  paid?: boolean;
  /** Free because their plan was still running (no new payment). */
  covered?: boolean;
  /** This email has a plan running until this date: they log in to unlock for free. */
  memberUntil?: string;
  /** That account has a password, so they log in with it (no emailed code). */
  hasPassword?: boolean;
  /** An account was created for this email when they paid. */
  accountNew?: boolean;
}
export const loadSaved = () => safeGet<SavedScreening>(SAVED_KEY);
export const saveSaved = (s: SavedScreening) => safeSet(SAVED_KEY, s);
export function clearSaved() {
  try {
    window.localStorage.removeItem(SAVED_KEY);
  } catch {}
}

/** Contact details to pre-fill on the results step (set when a signed-in person retakes the check). */
const PREFILL_KEY = "hc.prefill.v1";
export const loadPrefill = () => safeGet<{ email: string; phone?: string }>(PREFILL_KEY);
export const savePrefill = (p: { email: string; phone?: string }) => safeSet(PREFILL_KEY, p);

/**
 * Who uses this browser: their email (and phone and name if they gave them), so forms fill in by
 * themselves and the login page can offer "Continue as …". Kept only on this device; "Use a different
 * email" forgets it.
 */
const ME_KEY = "poveon.me.v1";
export interface Remembered { email: string; phone?: string; name?: string; hasAccount?: boolean }
export const loadMe = () => safeGet<Remembered>(ME_KEY);
export function rememberMe(p: Partial<Remembered>) {
  const email = p.email?.trim().toLowerCase();
  const prev = loadMe();
  // A different email starts fresh, so one person's phone never fills in for another.
  const base = prev && (!email || prev.email === email) ? prev : null;
  if (!email && !base) return;
  const clean = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== "")) as Partial<Remembered>;
  safeSet(ME_KEY, { ...base, ...clean, email: email ?? base!.email });
}
export function forgetMe() {
  try {
    window.localStorage.removeItem(ME_KEY);
  } catch {}
}
