"use client";
import { useCallback, useEffect, useState } from "react";
import { usePerson } from "@/lib/tools/person-context";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/buttons";
import { Card, Choices, Chips, Hint, PlusGate, StepTitle } from "@/components/tools/ui";
import { ReadingForm, type ReadingInput } from "@/components/tools/reading-form";
import { statusWord, type WatchStatus } from "@/lib/tools/watch";
import { whatsappShareLink } from "@/lib/whatsapp";

interface Reading { id: string; kind: "bp" | "sugar"; sys: number | null; dia: number | null; pulse: number | null; sugar: number | null; sugar_when: string | null; status: WatchStatus; added_by: string; created_at: string }
interface Member { user_id: string; role: "owner" | "watcher"; name: string; alerts: boolean }
interface Watch { id: string; name: string; relation: string; tracks: string[]; isOwner: boolean; members: Member[]; readings: Reading[] }
interface State { signedIn: boolean; plus: boolean; watches: Watch[] }

const TONE: Record<WatchStatus, string> = { good: "bg-good-bg text-good-text", check: "bg-check-bg text-check-text", act: "bg-act-bg text-act-text", urgent: "bg-act-text text-white" };
const ICON: Record<WatchStatus, "check" | "warning" | "alert"> = { good: "check", check: "warning", act: "alert", urgent: "alert" };
const RELATIONS = [["mother", "Mum"], ["father", "Dad"], ["grandparent", "Grandparent"], ["spouse", "Partner"], ["sibling", "Brother or sister"], ["other", "Someone else"]] as const;

const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 60) return m <= 1 ? "just now" : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};
const value = (r: Reading) => (r.kind === "bp" ? `${r.sys}/${r.dia}` : `${r.sugar}`);
const unitOf = (r: Reading) => (r.kind === "bp" ? "mmHg" : `mg/dL, ${r.sugar_when === "fasting" ? "before eating" : "any time"}`);

async function post(body: unknown) {
  const res = await fetch("/api/tools/family-watch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
  return j;
}

export function FamilyWatch() {
  const [s, setS] = useState<State | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => fetch("/api/tools/family-watch", { cache: "no-store" }).then((r) => r.json()).then((j: State) => { setS(j); return j; }), []);
  useEffect(() => { void load().then((j) => j.watches.length === 1 && setOpen(j.watches[0].id)); }, [load]);

  if (!s) return <div className="h-60 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" />;
  if (!s.signedIn) return <Intro />;
  const w = s.watches.find((x) => x.id === open);
  if (w) return <WatchView w={w} reload={load} back={s.watches.length > 1 ? () => setOpen(null) : undefined} onNew={() => { setOpen(null); setAdding(true); }} />;
  if (adding || !s.watches.length) return (
    <PlusGate what="Family Watch">
      <Create onDone={async (id) => { await load(); setOpen(id); setAdding(false); }} onCancel={s.watches.length ? () => setAdding(false) : undefined} />
    </PlusGate>
  );
  return (
    <div className="flex flex-col gap-3">
      {s.watches.map((x) => {
        const last = x.readings[0];
        return (
          <button key={x.id} type="button" onClick={() => setOpen(x.id)} className="flex items-center gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-4 text-left hover:border-line-strong">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-[18.5px] font-bold text-primary">{x.name[0]}</span>
            <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold">{x.name}</span><span className="block text-[13px] text-muted">{last ? `${value(last)} · ${ago(last.created_at)}` : "No readings yet"}</span></span>
            {last && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${TONE[last.status]}`}><Icon name={ICON[last.status]} size={12} strokeWidth={2.6} />{statusWord(last.status, last.kind, last.kind === "bp" ? last.sys! : last.sugar!)}</span>}
          </button>
        );
      })}
      <Button variant="secondary" icon="plus" onClick={() => setAdding(true)}>Watch someone else</Button>
    </div>
  );
}

function Intro() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-xl)] bg-[#161B22] p-5 text-white">
        <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 font-display text-[16.5px] font-bold">M</span><div><p className="text-[15.5px] font-bold">Mum</p><p className="text-[12.5px] text-white/65">Added by Mum · 8 min ago</p></div><span className="ml-auto inline-flex items-center gap-1 rounded-full bg-good-bg px-2.5 py-1 text-[12.5px] font-bold text-good-text"><Icon name="check" size={12} strokeWidth={2.6} />Normal</span></div>
        <p className="mt-4 font-display text-[42.5px] leading-none font-bold">128/82</p>
        <p className="mt-1 text-[12.5px] text-white/65">mmHg · seen by Tunde, Ada and you</p>
      </div>
      <ul className="flex flex-col gap-3">
        {[["phone", "Mum adds readings from her own phone", "A private link. No app, no password."], ["family", "Brothers and sisters see every reading", "From Lagos, London or Houston."], ["alert", "Everyone gets an email if a reading is high", "With clear advice on what to do."]].map(([icon, t, sub]) => (
          <li key={t} className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon name={icon as "phone"} size={20} strokeWidth={2} /></span><div><p className="text-[15px] font-semibold">{t}</p><p className="text-[13px] text-muted">{sub}</p></div></li>
        ))}
      </ul>
      <ButtonLink href="/login?next=/tools/family-watch" icon="user">Sign in to start</ButtonLink>
    </div>
  );
}

function Create({ onDone, onCancel }: { onDone: (id: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState("");
  const [relation, setRelation] = useState<(typeof RELATIONS)[number][0] | null>(null);
  const [tracks, setTracks] = useState<string[]>(["bp"]);
  const [me, setMe] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const field = "h-[52px] w-full rounded-[var(--radius-md)] border border-line-strong bg-surface px-3 text-[15px] focus:border-primary focus:outline-none";
  // People already in My family: one tap fills the form.
  const family = (usePerson()?.people ?? []).filter((p) => p.id !== "me" && RELATIONS.some((r) => r[0] === p.relation));
  return (
    <div className="flex flex-col gap-5">
      <StepTitle title="Who do you want to look after?" />
      {family.length > 0 && (
        <div>
          <p className="mb-2 text-[14px] font-semibold">From My family</p>
          <div className="flex flex-wrap gap-2">
            {family.map((p) => (
              <button key={p.id} type="button" aria-pressed={name === p.name} onClick={() => { setName(p.name); setRelation(p.relation as (typeof RELATIONS)[number][0]); }}
                className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold ${name === p.name ? "border-primary bg-primary text-white" : "border-line-strong bg-surface hover:border-ink/40"}`}>{p.name}</button>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] text-subtle">Or someone else:</p>
        </div>
      )}
      <Choices label="Relation" cols={2} value={relation} onChange={(r) => { setRelation(r); if (!name) setName(RELATIONS.find((x) => x[0] === r)![1].replace("Someone else", "").replace("Brother or sister", "").replace("Grandparent", "Grandma")); }} options={RELATIONS.map(([value, label]) => ({ value, label }))} />
      <label className="text-sm font-semibold">What do you call them?<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mum, Daddy, Mama Ngozi" maxLength={40} className={`mt-1.5 ${field}`} /></label>
      <div><p className="mb-2 text-sm font-semibold">What will you track?</p><Chips label="Track" values={tracks} onToggle={(t) => setTracks(tracks.includes(t) ? tracks.filter((x) => x !== t) : [...tracks, t])} options={[{ value: "bp", label: "Blood pressure" }, { value: "sugar", label: "Blood sugar" }]} /></div>
      <label className="text-sm font-semibold">Your name (shown to the family)<input value={me} onChange={(e) => setMe(e.target.value)} placeholder="e.g. Chioma" maxLength={40} className={`mt-1.5 ${field}`} /></label>
      {err && <p role="alert" className="text-[13px] text-act-text">{err}</p>}
      <Button icon="check" disabled={!name.trim() || !relation || !tracks.length || !me.trim()} onClick={async () => { try { setErr(null); const j = await post({ action: "create", name, relation, tracks, me }); onDone(j.watchId); } catch (e) { setErr((e as Error).message); } }}>Start watching</Button>
      {onCancel && <button type="button" onClick={onCancel} className="min-h-[44px] text-[14px] font-semibold text-muted">Cancel</button>}
    </div>
  );
}

function WatchView({ w, reload, back, onNew }: { w: Watch; reload: () => Promise<unknown>; back?: () => void; onNew: () => void }) {
  const [form, setForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [links, setLinks] = useState<{ invite?: string; reading?: string }>({});
  const [now] = useState(Date.now);
  const last = w.readings[0];
  const days = last ? (now - Date.parse(last.created_at)) / 86_400_000 : null;
  const meAlerts = w.members.find((m) => m.role === (w.isOwner ? "owner" : "watcher"))?.alerts ?? true;

  const save = async (r: ReadingInput) => {
    setBusy(true); setErr(null);
    try { await post({ action: "reading", watchId: w.id, reading: r }); await reload(); setForm(false); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const link = async (which: "invite" | "readingLink") => {
    try { const j = await post({ action: which, watchId: w.id }); setLinks((l) => ({ ...l, [which === "invite" ? "invite" : "reading"]: j.url })); } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div className="flex flex-col gap-5">
      {back && <button type="button" onClick={back} className="-mb-2 inline-flex min-h-[44px] items-center gap-1.5 self-start text-[14px] font-semibold text-primary"><Icon name="arrowLeft" size={16} strokeWidth={2.4} />Everyone</button>}
      <div className="rounded-[var(--radius-xl)] bg-[#161B22] p-5 text-white">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 font-display text-[16.5px] font-bold">{w.name[0]}</span>
          <div className="min-w-0"><p className="text-[16.5px] font-bold">{w.name}</p><p className="text-[12.5px] text-white/65">{last ? `Added by ${last.added_by} · ${ago(last.created_at)}` : "No readings yet"}</p></div>
          {last && <span className={`ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${TONE[last.status]}`}><Icon name={ICON[last.status]} size={12} strokeWidth={2.6} />{statusWord(last.status, last.kind, last.kind === "bp" ? last.sys! : last.sugar!)}</span>}
        </div>
        {last ? <><p className="tabular mt-4 font-display text-[46.5px] leading-none font-bold">{value(last)}</p><p className="mt-1 text-[12.5px] text-white/65">{unitOf(last)}</p></> : <p className="mt-4 text-[14px] text-white/80">Add the first reading below, or send {w.name} a link so they can add their own.</p>}
        {last && last.status === "urgent" && <p className="mt-4 rounded-[var(--radius-md)] bg-white p-3 text-[13px] leading-6 text-act-text"><b>Very high.</b> Call {w.name} now. If there&rsquo;s chest pain, a bad headache, weakness or confusion, call 112.</p>}
      </div>
      {days !== null && days > 3 && <Hint icon="clock" title={`No reading for ${Math.floor(days)} days`}>A gentle reminder to {w.name} helps. Regular readings catch problems early.</Hint>}

      {form ? (
        <Card><StepTitle title={`New reading for ${w.name}`} /><ReadingForm tracks={w.tracks} onSubmit={save} busy={busy} />{err && <p role="alert" className="mt-2 text-[13px] text-act-text">{err}</p>}<button type="button" onClick={() => setForm(false)} className="mt-2 min-h-[44px] w-full text-[14px] font-semibold text-muted">Cancel</button></Card>
      ) : <Button icon="plus" onClick={() => setForm(true)}>Add a reading</Button>}

      {w.readings.length > 1 && <Trend readings={w.readings} />}

      {w.readings.length > 0 && (
        <Card>
          <h3 className="text-[15.5px] font-bold">Recent readings</h3>
          <ul className="mt-2 divide-y divide-line">
            {w.readings.slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${TONE[r.status]}`}><Icon name={ICON[r.status]} size={14} strokeWidth={2.6} /></span>
                <div className="min-w-0 flex-1"><p className="tabular text-[15px] font-semibold">{value(r)} <span className="text-[12.5px] font-normal text-muted">{r.kind === "bp" ? "mmHg" : "mg/dL"}</span></p><p className="text-[12.5px] text-muted">{r.added_by} · {ago(r.created_at)}</p></div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h3 className="text-[15.5px] font-bold">The family</h3>
        <ul className="mt-3 flex flex-wrap gap-2">{w.members.map((m) => <li key={m.user_id} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-[13px] font-semibold"><Icon name="user" size={14} strokeWidth={2} />{m.name}{m.role === "owner" && <span className="text-[12px] font-normal text-muted">(set up)</span>}</li>)}</ul>
        {w.isOwner && (
          <div className="mt-4 flex flex-col gap-3">
            <ShareRow label="Invite a brother or sister" sub="They'll see readings and get alerts. Link works for 14 days." url={links.invite} onMake={() => link("invite")} msg={(u) => `Join me in looking after ${w.name}'s health on Poveon. You'll see every reading and get an alert if one is high: ${u}`} />
            <ShareRow label={`Link for ${w.name}'s phone`} sub="Lets them add readings without an account. Keep it private." url={links.reading} onMake={() => link("readingLink")} msg={(u) => `${w.name}, use this link to send your blood pressure readings to the family. Save it on your phone: ${u}`} />
          </div>
        )}
        <label className="mt-4 flex min-h-[44px] items-center justify-between gap-3 border-t border-line pt-3 text-[14px]">Email me if a reading is high
          <input type="checkbox" checked={meAlerts} onChange={async (e) => { await post({ action: "alerts", watchId: w.id, on: e.target.checked }); await reload(); }} className="h-6 w-6 accent-[var(--color-primary)]" />
        </label>
      </Card>
      {err && !form && <p role="alert" className="text-[13px] text-act-text">{err}</p>}
      <div className="flex justify-between">
        <button type="button" onClick={onNew} className="min-h-[44px] text-[13px] font-semibold text-primary">Watch someone else</button>
        <button type="button" onClick={async () => { if (confirm(w.isOwner ? `Delete ${w.name} and all readings for everyone?` : `Stop watching ${w.name}?`)) { await post({ action: w.isOwner ? "delete" : "leave", watchId: w.id }); location.reload(); } }} className="min-h-[44px] text-[13px] font-semibold text-muted underline">{w.isOwner ? "Delete" : "Leave"}</button>
      </div>
      <p className="text-center text-[12px] text-subtle">Readings are shared only with the family members listed above. <Link href="/privacy" className="underline">Privacy</Link></p>
    </div>
  );
}

function ShareRow({ label, sub, url, onMake, msg }: { label: string; sub: string; url?: string; onMake: () => void; msg: (u: string) => string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-[var(--radius-lg)] bg-surface-2 p-3.5">
      <p className="text-[14px] font-semibold">{label}</p><p className="text-[12.5px] text-muted">{sub}</p>
      {url ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={whatsappShareLink(msg(url))} target="_blank" rel="noreferrer" className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-primary text-[13px] font-semibold text-white"><Icon name="whatsapp" size={16} strokeWidth={2} />WhatsApp</a>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(url); setCopied(true); }} className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-line-strong bg-surface text-[13px] font-semibold"><Icon name={copied ? "check" : "link"} size={16} strokeWidth={2} />{copied ? "Copied" : "Copy link"}</button>
        </div>
      ) : <button type="button" onClick={onMake} className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-primary"><Icon name="link" size={16} strokeWidth={2} />Make the link</button>}
    </div>
  );
}

function Trend({ readings }: { readings: Reading[] }) {
  const bp = readings.filter((r) => r.kind === "bp").slice(0, 14).reverse();
  const sg = readings.filter((r) => r.kind === "sugar").slice(0, 14).reverse();
  const rows = bp.length >= 2 ? bp : sg;
  if (rows.length < 2) return null;
  const isBp = rows === bp;
  const vals = rows.map((r) => (isBp ? r.sys! : r.sugar!));
  const lo = Math.min(...vals, isBp ? 110 : 70) - 10, hi = Math.max(...vals, isBp ? 160 : 200) + 10;
  const W = 300, H = 120, x = (i: number) => (i / (rows.length - 1)) * (W - 16) + 8, y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const limit = isBp ? 135 : 126;
  return (
    <Card>
      <h3 className="text-[15.5px] font-bold">{isBp ? "Top number, last readings" : "Blood sugar, last readings"}</h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-[130px] w-full" role="img" aria-label="Trend">
        <rect x="0" y={y(limit)} width={W} height={H - y(limit)} fill="#E6F4EE" />
        <line x1="0" x2={W} y1={y(limit)} y2={y(limit)} stroke="#2FA383" strokeDasharray="4 4" />
        <text x={W - 4} y={y(limit) - 4} textAnchor="end" fontSize="10" fill="#116149">{limit}</text>
        <polyline points={rows.map((r, i) => `${x(i)},${y(vals[i])}`).join(" ")} fill="none" stroke="#161B22" strokeWidth="2.5" strokeLinejoin="round" />
        {rows.map((r, i) => <circle key={r.id} cx={x(i)} cy={y(vals[i])} r="4.5" fill={r.status === "good" ? "#2FA383" : r.status === "check" ? "#FFC23D" : "#C0392B"} stroke="#fff" strokeWidth="1.5" />)}
      </svg>
      <p className="mt-1 text-[12px] text-subtle">Green area: healthy at home (below {limit}{isBp ? " mmHg" : " mg/dL fasting"}).</p>
    </Card>
  );
}
