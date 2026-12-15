"use server";
import { currentUser } from "@/lib/supabase/server";
import { markTestDone, toggleTask } from "@/lib/pove-call/tasks";

/** Tick or untick one of Dr Pove's items (for one day, if it repeats daily). */
export async function toggleTaskAction(id: string, day: string, on: boolean): Promise<boolean> {
  const u = await currentUser();
  if (!u) return false;
  return toggleTask(u.id, String(id), String(day), !!on);
}

/** Mark a test as done (or not), from the checklist or the Tests page. */
export async function markTestAction(ref: string, title: string, on: boolean): Promise<boolean> {
  const u = await currentUser();
  if (!u) return false;
  return markTestDone(u.id, String(ref), String(title), !!on);
}
