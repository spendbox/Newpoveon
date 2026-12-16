"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";
import { deleteTaskAction, editTaskAction } from "./checklist-actions";

export interface EditTarget { ids: string[]; title: string; note: string; noteLabel: string; kind: "item" | "card" }

/** Change or delete one of your items: a checklist item, or an everyday card from Dr. Pove. */
export function EditItem({ target, onClose }: { target: EditTarget; onClose: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(target.title);
  const [note, setNote] = useState(target.note);
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onClose]);
  const what = target.kind === "card" ? "card" : "item";
  const save = () => start(async () => {
    if (!title.trim()) { setErr("Please give it a name."); return; }
    const ok = await editTaskAction(target.ids, title, note).catch(() => false);
    if (!ok) { setErr("Couldn't save. Please try again."); return; }
    onClose(); router.refresh();
  });
  const remove = () => start(async () => {
    const ok = await deleteTaskAction(target.ids).catch(() => false);
    if (!ok) { setErr("Couldn't delete. Please try again."); return; }
    onClose(); router.refresh();
  });
  const field = "mt-1 w-full rounded-[var(--radius-md)] border border-line-strong bg-white px-3.5 py-3 text-[16px] text-ink outline-none focus:border-ink";
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="edit-h">
      <button type="button" className="absolute inset-0 bg-[#161B22]/65" onClick={onClose} aria-label="Close" />
      <div className="relative max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-surface p-5 text-ink sm:rounded-[28px]">
        <div className="flex items-center justify-between gap-3">
          <h2 id="edit-h" className="text-[20px] font-bold">Edit {what}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2"><Icon name="close" size={18} strokeWidth={2.4} /></button>
        </div>
        <label className="mt-3 block text-[14px] font-semibold">What it says
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
        </label>
        <label className="mt-3 block text-[14px] font-semibold">{target.noteLabel}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={target.kind === "card" ? 1200 : 400} className={`${field} resize-y`} />
        </label>
        {err && <p role="alert" className="mt-3 text-[14px] font-semibold text-act-text">{err}</p>}
        <button type="button" onClick={save} disabled={busy} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-bold text-white disabled:opacity-60">
          <Icon name="check" size={18} strokeWidth={2.6} />{busy ? "Saving…" : "Save"}
        </button>
        {!ask ? (
          <button type="button" onClick={() => setAsk(true)} disabled={busy} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-semibold text-act-text hover:bg-act-bg">
            <Icon name="trash" size={17} strokeWidth={2.2} />Delete this {what}
          </button>
        ) : (
          <div role="alertdialog" aria-label={`Delete this ${what}?`} className="mt-3 rounded-[var(--radius-lg)] bg-act-bg p-3 text-act-text">
            <p className="text-[14.5px] font-semibold">Delete this {what} for good? It won&apos;t come back{target.kind === "card" ? " on later days" : ""}.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={remove} disabled={busy} className="min-h-[44px] flex-1 rounded-full bg-act-text px-4 text-[15px] font-bold text-white disabled:opacity-60">{busy ? "Deleting…" : "Delete"}</button>
              <button type="button" onClick={() => setAsk(false)} className="min-h-[44px] flex-1 rounded-full px-4 text-[15px] font-semibold">Keep</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
