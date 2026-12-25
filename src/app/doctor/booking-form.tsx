"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { homeHref } from "@/components/home-link";
import { useRouter } from "@/lib/router";
import { Icon } from "@/components/icons";
import { AnswerTile } from "@/components/client";
import { AttachmentsInput } from "@/components/attachments-input";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { Steps, type Step } from "@/components/steps";
import { VoiceNote } from "@/components/voice-note";
import { loadMe, loadSaved, rememberMe } from "@/lib/storage";
import { clockTime } from "@/lib/time";
import { memberPrice, type Discount } from "@/lib/plan/perks";
import { whatsappLink } from "@/lib/whatsapp";

type Type = { id: string; code: string; name: string; description: string | null; grp: string; doctor_type: string; duration_min: number; price_naira: number | null; urgent_check: boolean; credit_to_plan: boolean };
type Slot = { startsAt: string };

const TZ = "Africa/Lagos";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const time = { format: (d: Date) => clockTime(d, TZ) };
const clock = { format: (d: Date) => clockTime(d, TZ, { seconds: true }) };
const hour = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ });
const longDay = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
const shortDay = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const monthTitle = new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" });
const ngn = (n: number) => `₦${n.toLocaleString("en-NG")}`;
/** "YYYY-MM-DD" → a Date at noon UTC on that calendar day (for labels only). */
const keyDate = (k: string) => new Date(`${k}T12:00:00Z`);
const addDays = (k: string, n: number) => new Date(keyDate(k).getTime() + n * 86400000).toISOString().slice(0, 10);

const DANGER = [
  "Chest pain or pressure",
  "Trouble breathing",
  "Fainting, a fit, or very drowsy",
  "Weakness on one side, face drooping or trouble speaking",
  "Very heavy bleeding",
  "A sudden, severe headache",
  "Pregnant with bleeding, a bad headache or the baby moving less",
  "Thoughts of harming yourself",
];

/** Live clock, updated every second. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start the clock after mount
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export type Perk = { isMember: boolean; discount: Discount; label: string; planPrice: number } | null;

export function BookingForm({ types, preselect, defaultReason, perk = null, account = null }: {
  types: Type[]; preselect: string | null; defaultReason: string; perk?: Perk;
  /** The signed-in person's details, which fill the form first. */
  account?: { email: string; name: string | null; phone: string | null } | null;
}) {
  const router = useRouter();
  // A topic is only set when someone arrives from a guide or result card (e.g. "Help me stop smoking").
  const [topicId, setTopicId] = useState<string | null>(types.find((t) => t.code === preselect)?.id ?? null);
  const [danger, setDanger] = useState<"yes" | "no" | null>(null);
  const [reason, setReason] = useState(defaultReason);
  const [showNote, setShowNote] = useState(!!defaultReason);
  const [files, setFiles] = useState<File[]>([]);
  const [showFiles, setShowFiles] = useState(false);
  const [voice, setVoice] = useState<Blob | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [showCal, setShowCal] = useState(false);
  const [calMonth, setCalMonth] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [callMe, setCallMe] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [share, setShare] = useState(true);
  /** Details already known (account or this device): show a summary with "Change" instead of empty boxes. */
  const [editDetails, setEditDetails] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<ReturnType<typeof loadSaved>>(null);
  const [myTz, setMyTz] = useState<string | null>(null);
  const now = useNow();
  const [leaving, setLeaving] = useState(false);
  const allowLeave = useRef(false);
  const dirty = !!voice || reason.trim().length > 0 || files.length > 0;

  // The ✕ in the page header asks the same question.
  useEffect(() => {
    const ask = () => (types.length ? setLeaving(true) : router.push(homeHref()));
    window.addEventListener("hc:leave-booking", ask);
    return () => window.removeEventListener("hc:leave-booking", ask);
  }, [types.length, router]);
  // Closing the tab or refreshing with a recording in progress: let the browser warn.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { if (!allowLeave.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!leaving) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLeaving(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [leaving]);

  useEffect(() => {
    const s = loadSaved();
    /* eslint-disable react-hooks/set-state-in-effect -- prefill from this browser */
    setSaved(s);
    // Fill in what we know, best source first: the account, then this device, then the last check.
    const me = loadMe();
    const sameMe = me && (!account || me.email === account.email.toLowerCase()) ? me : null;
    const sameSaved = s && (!account || s.email.toLowerCase() === account.email.toLowerCase()) ? s : null;
    const e = account?.email || sameMe?.email || sameSaved?.email || "";
    const n = account?.name || sameMe?.name || sameSaved?.name || "";
    const p = account?.phone || sameMe?.phone || sameSaved?.phone || "";
    setEmail(e);
    setName(n);
    setPhone(p);
    if (n.trim().length > 1 && p.trim().length > 6 && /\S+@\S+\.\S+/.test(e)) setEditDetails(false);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== TZ && new Date().toLocaleString("en-GB", { timeZone: tz }) !== new Date().toLocaleString("en-GB", { timeZone: TZ })) setMyTz(tz);
    /* eslint-enable react-hooks/set-state-in-effect */
    fetch("/api/slots").then((r) => r.json()).then((d) => setSlots(d.slots ?? [])).catch(() => setSlots([]));
    // Read once on arrival; the account doesn't change while the form is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remember details as they're typed, so they're never lost if the person leaves and comes back.
  useEffect(() => {
    if (!/\S+@\S+\.\S+/.test(email)) return;
    const t = setTimeout(() => rememberMe({ email, phone: phone.trim() || undefined, name: name.trim() || undefined }), 600);
    return () => clearTimeout(t);
  }, [email, phone, name]);

  const topic = types.find((t) => t.id === topicId) ?? null;
  // Everyone else books a general consult: no categories to choose from.
  const general = types.find((t) => t.code === "doctor-consult") ?? types.find((t) => t.code === "new-symptom") ?? types[0] ?? null;
  const type = topic ?? general;
  const fee = type?.price_naira ?? null;
  const pay = fee != null && perk?.isMember ? memberPrice(fee, perk.discount) : fee;
  const totalBytes = (voice?.size ?? 0) + files.reduce((n, f) => n + f.size, 0);
  const tooBig = totalBytes > 4_000_000;
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of slots ?? []) {
      const k = dayKey.format(new Date(s.startsAt));
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [slots]);
  const days = [...byDay.keys()].sort();
  const today = now ? dayKey.format(now) : days[0] ?? null;
  const tomorrow = today ? addDays(today, 1) : null;
  const activeDay = day ?? (today && byDay.has(today) ? today : days[0] ?? null);
  const mine = myTz ? { format: (d: Date) => clockTime(d, myTz) } : null;
  const wa = whatsappLink("Hello, I'd like to talk to a doctor.");

  async function submit() {
    if (!type) return;
    setBusy(true);
    setError(null);
    const data = { consultTypeId: type.id, startsAt: callMe ? null : startsAt, name, phone, email, reason, shareResults: share, screeningId: saved?.screeningId, ownerToken: saved?.ownerToken };
    rememberMe({ email, phone, name });
    const form = new FormData();
    form.set("data", JSON.stringify(data));
    if (voice) form.set("voice", voice, `voice.${voice.type.includes("mp4") ? "m4a" : voice.type.includes("ogg") ? "ogg" : "webm"}`);
    files.forEach((f) => form.append("attachment", f, f.name));
    const res = await fetch("/api/bookings", { method: "POST", body: form }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && d.authorizationUrl) {
      window.location.assign(d.authorizationUrl); // Paystack's secure payment page
      return;
    }
    setBusy(false);
    setError(d.error || "Something went wrong. Please try again.");
    if (res?.status === 409) {
      setStartsAt(null);
      fetch("/api/slots").then((r) => r.json()).then((x) => setSlots(x.slots ?? []));
    }
  }

  if (types.length === 0) {
    return (
      <div className="mt-6">
        <Notice tone="warn">Online booking is being set up. {wa ? <a className="underline" href={wa}>Message us on WhatsApp</a> : "Please check back soon"} and we&apos;ll help you straight away.</Notice>
      </div>
    );
  }

  const parts = (list: Slot[]) => [
    { label: "Morning", items: list.filter((s) => Number(hour.format(new Date(s.startsAt))) < 12) },
    { label: "Afternoon", items: list.filter((s) => { const h = Number(hour.format(new Date(s.startsAt))); return h >= 12 && h < 17; }) },
    { label: "Evening", items: list.filter((s) => Number(hour.format(new Date(s.startsAt))) >= 17) },
  ].filter((p) => p.items.length);

  const pickDay = (k: string) => { setDay(k); setStartsAt(null); setCallMe(false); };
  const quick = (k: string | null, label: string) => {
    if (!k) return null;
    const has = byDay.has(k);
    const on = activeDay === k && !showCal;
    return (
      <button type="button" disabled={!has} aria-pressed={on} onClick={() => { pickDay(k); setShowCal(false); }}
        className={`flex min-h-[64px] flex-1 flex-col items-center justify-center rounded-[var(--radius-lg)] border px-3 transition-colors disabled:opacity-45 ${on ? "border-primary bg-primary text-white" : "border-line bg-surface hover:border-line-strong"}`}>
        <span className="font-semibold">{label}</span>
        <span className={`text-xs ${on ? "text-white/80" : "text-muted"}`}>{has ? shortDay.format(keyDate(k)) : "Fully booked"}</span>
      </button>
    );
  };

  // Month calendar for "Choose a date"
  const month = calMonth ?? (activeDay ?? today ?? "").slice(0, 7);
  const cal = (() => {
    if (!month) return [];
    const first = `${month}-01`;
    const lead = (keyDate(first).getUTCDay() + 6) % 7; // Monday first
    const len = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
    return [...Array(lead).fill(null), ...Array.from({ length: len }, (_, i) => addDays(first, i))];
  })();
  const monthShift = (n: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setCalMonth(d.toISOString().slice(0, 7));
  };
  const firstMonth = (days[0] ?? today ?? "").slice(0, 7);
  const lastMonth = (days.at(-1) ?? today ?? "").slice(0, 7);

  const steps: Step[] = [
    {
      key: "talk", title: "What's going on?", hint: "Record a voice note. It's the quickest way to tell your doctor. Only your doctor will hear it.",
      valid: (reason.trim().length > 2 || !!voice) && !tooBig,
      content: (
        <>
          {topic && (
            <p className="flex items-center gap-2 self-start rounded-full bg-primary-soft py-1 pr-1 pl-3 text-sm font-medium text-primary">
              About: {topic.name}
              <button type="button" onClick={() => setTopicId(null)} aria-label="Remove this topic" className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-primary/10"><Icon name="close" size={12} strokeWidth={2.4} /></button>
            </p>
          )}
          <VoiceNote hero value={voice} onChange={setVoice} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setShowNote(!showNote)} aria-expanded={showNote}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border px-3 text-[14px] font-semibold whitespace-nowrap ${showNote ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface hover:bg-surface-2"}`}>
              <Icon name="edit" size={18} strokeWidth={2} /> {voice ? "Add a note" : "Write instead"}
            </button>
            <button type="button" onClick={() => setShowFiles(!showFiles)} aria-expanded={showFiles || files.length > 0}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border px-3 text-[14px] font-semibold whitespace-nowrap ${showFiles || files.length ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface hover:bg-surface-2"}`}>
              <Icon name="link" size={18} strokeWidth={2} /> {files.length ? `${files.length} file${files.length > 1 ? "s" : ""}` : "Add a file"}
            </button>
          </div>
          {showNote && (
            <Field id="b-reason" label="Your note"><textarea id="b-reason" rows={4} className={`${inputCls} py-3`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} placeholder="e.g. Fever and headache for 3 days, worse at night" /></Field>
          )}
          {(showFiles || files.length > 0) && <AttachmentsInput files={files} onChange={setFiles} />}
          {tooBig && <Notice tone="warn">That&apos;s a bit too much to send at once. Please remove a file or record a shorter note.</Notice>}
        </>
      ),
    },
  ];

  // Safety first: danger signs are checked before anything else.
  if (type?.urgent_check) {
    steps.unshift({
      key: "safety", title: "First, a quick safety check", hint: "Do you have any of these right now?", valid: danger === "no",
      content: (
        <>
          <ul className="grid gap-2 rounded-[var(--radius-lg)] bg-surface-2 p-4 text-[14px]">
            {DANGER.map((d) => <li key={d} className="flex gap-2"><Icon name="alert" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-act-text" />{d}</li>)}
          </ul>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Any of these now?">
            <AnswerTile layout="rows" label="Yes, one of these" selected={danger === "yes"} onClick={() => setDanger("yes")} />
            <AnswerTile layout="rows" label="No, none of these" selected={danger === "no"} onClick={() => setDanger("no")} />
          </div>
          {danger === "yes" && (
            <div className="rounded-[var(--radius-lg)] bg-act-bg p-4 text-act-text" role="alert">
              <p className="font-semibold">Please get urgent help now. Don&apos;t wait for a booked consult.</p>
              <p className="mt-1 text-sm">Call <a href="tel:112" className="font-semibold underline">112</a> or go to the nearest hospital emergency department. If you&apos;re having thoughts of harming yourself, please tell someone you trust and call 112.</p>
            </div>
          )}
        </>
      ),
    });
  }

  steps.push(
    {
      key: "time", title: "When should your consult start?", hint: `Pick a start time. Your doctor will call you then, and the consult lasts about ${type?.duration_min ?? 20} minutes.`, valid: Boolean(startsAt || callMe || (slots && slots.length === 0)),
      content: slots === null ? (
        <p className="text-muted">Finding times…</p>
      ) : slots.length === 0 ? (
        <Notice>No start times are open online right now. Carry on and we&apos;ll call you to agree when your consult starts.</Notice>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-surface-2 px-4 py-3">
            <div>
              <p className="text-xs text-muted">Time now in Nigeria</p>
              <p className="font-display text-2xl font-semibold tabular" aria-live="off">{now ? clock.format(now) : "…"}</p>
            </div>
            {mine && now && (
              <div className="text-right">
                <p className="text-xs text-muted">Your time</p>
                <p className="font-display text-lg font-semibold tabular">{mine.format(now)}</p>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            {quick(today, "Today")}
            {quick(tomorrow, "Tomorrow")}
            <button type="button" aria-expanded={showCal} onClick={() => setShowCal(!showCal)}
              className={`flex min-h-[64px] flex-1 flex-col items-center justify-center rounded-[var(--radius-lg)] border px-3 transition-colors ${showCal || (activeDay && activeDay !== today && activeDay !== tomorrow) ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-line-strong"}`}>
              <span className="flex items-center gap-1 font-semibold"><Icon name="calendar" size={16} strokeWidth={2} /> Other day</span>
              <span className="text-xs text-muted">{activeDay && activeDay !== today && activeDay !== tomorrow ? shortDay.format(keyDate(activeDay)) : "Pick a date"}</span>
            </button>
          </div>

          {showCal && (
            <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
              <div className="mb-3 flex items-center justify-between">
                <button type="button" onClick={() => monthShift(-1)} disabled={month <= firstMonth} aria-label="Previous month" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30"><Icon name="arrowLeft" size={18} strokeWidth={2} /></button>
                <p className="font-semibold">{monthTitle.format(keyDate(`${month}-01`))}</p>
                <button type="button" onClick={() => monthShift(1)} disabled={month >= lastMonth} aria-label="Next month" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30"><Icon name="arrowRight" size={18} strokeWidth={2} /></button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}</div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {cal.map((k, i) => k === null ? <span key={`b${i}`} /> : (
                  <button key={k} type="button" disabled={!byDay.has(k)} onClick={() => { pickDay(k); setShowCal(false); }}
                    aria-label={`${shortDay.format(keyDate(k))}${byDay.has(k) ? "" : ", no times"}`} aria-pressed={activeDay === k}
                    className={`flex aspect-square items-center justify-center rounded-full text-sm tabular transition-colors disabled:text-subtle/40 ${activeDay === k ? "bg-primary font-semibold text-white" : byDay.has(k) ? "font-semibold hover:bg-primary-soft" : ""} ${k === today && activeDay !== k ? "ring-1 ring-primary" : ""}`}>
                    {Number(k.slice(8))}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeDay && !showCal && (
            <>
              <p className="font-semibold">{longDay.format(new Date(byDay.get(activeDay)?.[0]?.startsAt ?? keyDate(activeDay)))}</p>
              {parts(byDay.get(activeDay) ?? []).map((p) => (
                <div key={p.label}>
                  <p className="mb-2 text-xs font-semibold tracking-[0.06em] text-subtle uppercase">{p.label}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={`${p.label} times`}>
                    {p.items.map((s) => {
                      const on = startsAt === s.startsAt;
                      return (
                        <button key={s.startsAt} type="button" role="radio" aria-checked={on} onClick={() => { setStartsAt(s.startsAt); setCallMe(false); }}
                          className={`flex min-h-[52px] flex-col items-center justify-center rounded-[var(--radius-md)] border text-[14px] font-medium tabular ${on ? "border-primary bg-primary text-white" : "border-line bg-surface hover:border-line-strong"}`}>
                          {time.format(new Date(s.startsAt))}
                          {mine && <span className={`text-[11px] font-normal ${on ? "text-white/80" : "text-muted"}`}>{mine.format(new Date(s.startsAt))} yours</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}

          {startsAt && (
            <p className="flex items-center gap-2 rounded-[var(--radius-md)] bg-primary-soft px-4 py-3 text-sm font-medium text-primary"><Icon name="check" size={16} strokeWidth={2.6} /> Starts {longDay.format(new Date(startsAt))} at {time.format(new Date(startsAt))}, ends about {time.format(new Date(new Date(startsAt).getTime() + (type?.duration_min ?? 20) * 60000))}</p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-primary" checked={callMe} onChange={(e) => { setCallMe(e.target.checked); if (e.target.checked) setStartsAt(null); }} />
            None of these work. Call me to agree a start time.
          </label>
        </>
      ),
    },
    {
      key: "you", title: editDetails ? "Your details" : "Is this still right?", hint: "Your doctor will call this number.", valid: name.trim().length > 1 && phone.trim().length > 6 && /\S+@\S+\.\S+/.test(email),
      content: (
        !editDetails ? (
          <div className="flex items-start justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <dl className="grid min-w-0 gap-1 text-[14px]">
              <div><dt className="sr-only">Name</dt><dd className="font-semibold">{name}</dd></div>
              <div><dt className="sr-only">Phone</dt><dd className="text-muted">{phone}</dd></div>
              <div><dt className="sr-only">Email</dt><dd className="break-all text-muted">{email}</dd></div>
            </dl>
            <button type="button" onClick={() => setEditDetails(true)} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary-soft">Change</button>
          </div>
        ) : (
        <>
          <Field id="b-name" label="Your name"><input id="b-name" autoComplete="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field id="b-phone" label="Phone or WhatsApp number"><input id="b-phone" type="tel" autoComplete="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000" /></Field>
          <Field id="b-email" label="Email (for your receipt)"><input id="b-email" type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        </>
        )
      ),
    },
    {
      key: "pay", title: "Check and pay", valid: !!type,
      content: type && (
        <>
          <dl className="grid gap-2.5 rounded-[var(--radius-lg)] bg-surface-2 p-4 text-sm">
            {topic && <div className="flex justify-between gap-4"><dt className="text-muted">About</dt><dd className="text-right font-medium">{topic.name}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">You&apos;ll see</dt><dd className="text-right font-medium">A {type.doctor_type.toLowerCase()}, about {type.duration_min} min</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Starts</dt><dd className="text-right font-medium">{startsAt ? `${longDay.format(new Date(startsAt))}, ${time.format(new Date(startsAt))}` : "We'll call to agree a start time"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Your message</dt><dd className="text-right font-medium">{[voice && "Voice note", reason.trim() && "Note", files.length && `${files.length} file${files.length > 1 ? "s" : ""}`].filter(Boolean).join(" + ")}</dd></div>
            <div className="flex justify-between gap-4 border-t border-line pt-2.5"><dt className="text-muted">Fee</dt><dd className="text-right text-base font-semibold tabular">
              {pay != null && fee != null && pay < fee ? <><span className="mr-2 text-sm font-normal text-subtle line-through">{ngn(fee)}</span>{ngn(pay)}</> : fee != null ? ngn(fee) : "—"}
            </dd></div>
            {pay != null && fee != null && pay < fee && <p className="text-right text-xs font-semibold text-good-text">Health plan member: {perk!.label}</p>}
          </dl>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-primary" checked={share} onChange={(e) => setShare(e.target.checked)} />
            <span className="text-sm">Share my Poveon results with the doctor.<span className="block text-xs text-subtle">{saved ? "Your latest saved results will be attached." : "If you've saved results with us, they'll be attached."}</span></span>
          </label>
          {perk && !perk.isMember && fee != null && memberPrice(fee, perk.discount) < fee && (
            <a href="/check" className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-primary/30 bg-primary-soft p-4">
              <Icon name="target" size={20} strokeWidth={2} className="mt-0.5 shrink-0 text-primary" />
              <span className="text-sm"><b className="text-ink">Take the health check ({ngn(perk.planPrice)}) and get a personal plan plus {perk.label} all consultations.</b> <span className="text-muted">Do the check first, then come back to book.</span></span>
            </a>
          )}
          <p className="flex items-center gap-1.5 text-xs text-subtle"><Icon name="shield" size={14} /> Secure payment by Paystack. Card, bank transfer or USSD.</p>
        </>
      ),
    },
  );

  return (
    <>
      <Steps variant="full" steps={steps} onSubmit={submit} onExit={() => setLeaving(true)} submitLabel={pay != null ? `Pay ${ngn(pay)} and book` : "Book"} busy={busy} error={error} />
      {leaving && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="leave-title" onClick={() => setLeaving(false)}>
          <div className="w-full max-w-sm rounded-[var(--radius-xl)] bg-surface p-6 shadow-[var(--shadow-lg)]" onClick={(e) => e.stopPropagation()}>
            <h2 id="leave-title" className="text-xl font-semibold">Stop booking?</h2>
            <p className="mt-1 text-[14px] text-muted">{dirty ? "Your voice note, note and files won't be saved, and no consult will be booked." : "No consult will be booked."}</p>
            <div className="mt-5 flex flex-col gap-2">
              <Button autoFocus onClick={() => setLeaving(false)}>Keep booking</Button>
              <Button variant="secondary" onClick={() => { allowLeave.current = true; router.push(homeHref()); }}>Yes, leave</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** The ✕ in the booking page header: asks before leaving. */
export function LeaveBookingButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("hc:leave-booking"))} aria-label="Close"
      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2">
      <Icon name="close" size={18} strokeWidth={2} />
    </button>
  );
}
