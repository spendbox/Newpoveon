"use server";
import { currentUser } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { deleteTasks, editTasks, markTestDone, toggleTask } from "@/lib/pove-call/tasks";

/** Tick or untick one of Dr. Pove's items (for one day, if it repeats daily). */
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

/** Change the words of one of their items (or an everyday card from Dr. Pove). */
export async function editTaskAction(ids: string[], title: string, note: string): Promise<boolean> {
  const u = await currentUser();
  if (!u) return false;
  const ok = await editTasks(u.id, (Array.isArray(ids) ? ids : []).map(String), String(title ?? ""), String(note ?? ""));
  if (ok) revalidatePath("/account");
  return ok;
}

/** Delete one of their items (or an everyday card from Dr. Pove). */
export async function deleteTaskAction(ids: string[]): Promise<boolean> {
  const u = await currentUser();
  if (!u) return false;
  const ok = await deleteTasks(u.id, (Array.isArray(ids) ? ids : []).map(String));
  if (ok) revalidatePath("/account");
  return ok;
}
