"use client";
/**
 * "Who is this for?" Tools that can be used for a family member ask first, then remember the
 * answer. Every tool gets the chosen person (and what we know about them) through PersonContext,
 * and keeps its data per person (see useToolState).
 *
 * Signed in: the people are you and everyone in My family, and new people are added to My family.
 * Signed out: people are kept on this phone.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/buttons";
import { Avatar } from "@/app/account/people-switcher";
import { Choices, StepTitle } from "@/components/tools/ui";
import { PersonContext, type PersonCtx } from "@/lib/tools/person-context";
import { mergeFacts, personLine, PERSON_GENOTYPES, type Facts, type Person } from "@/lib/tools/people";
import type { Tool } from "@/lib/tools/registry";
import { uid } from "@/lib/tools/store";

const LOCAL = "poveon.tool.people.v1";
const LAST = "poveon.tool.for.v1";
interface Local { me: Facts; others: Person[] }

function readLocal(): Local {
  try {
    const raw = JSON.parse(window.localStorage.getItem(LOCAL) ?? "null") as Local | null;
    return { me: raw?.me ?? {}, others: Array.isArray(raw?.others) ? raw.others : [] };
  } catch {
    return { me: {}, others: [] };
  }
}
function writeLocal(l: Local) {
  try { window.localStorage.setItem(LOCAL, JSON.stringify(l)); } catch {}
}
function remember(id: string) {
  try { window.localStorage.setItem(LAST, id); } catch {}
}
function lastChosen(): string | null {
  try { return window.localStorage.getItem(LAST); } catch { return null; }
}
function setForInUrl(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("for", id); else url.searchParams.delete("for");
  window.history.replaceState(window.history.state, "", url);
}

const ME: Person = { id: "me", name: "Me", relation: "me", facts: {}, statuses: {} };

export function ForPerson({ tool, children }: { tool: Tool; children: ReactNode }) {
  const [loaded, setLoaded] = useState<{ signedIn: boolean; people: Person[] } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let live = true;
    const local = readLocal();
    const fromUrl = new URLSearchParams(window.location.search).get("for");
    fetch("/api/tools/people", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ signedIn: false, people: [] }))
      .then((res: { signedIn: boolean; people: Person[] }) => {
        if (!live) return;
        const account = res.signedIn && res.people.length > 0;
        const people = account
          ? res.people.map((p) => (p.id === "me" ? { ...p, facts: mergeFacts(local.me, p.facts) } : p))
          : [{ ...ME, facts: local.me }, ...local.others];
        setLoaded({ signedIn: account, people });
        if (!tool.forOthers) setChosen("me");
        else if (fromUrl && people.some((p) => p.id === fromUrl)) setChosen(fromUrl);
      });
    return () => { live = false; };
  }, [tool.forOthers]);

  const choose = useCallback((id: string | null) => {
    setChosen(id);
    setAdding(false);
    if (id) remember(id);
    if (tool.forOthers) setForInUrl(id);
    if (id) window.scrollTo({ top: 0 });
  }, [tool.forOthers]);

  const saveFacts = useCallback((patch: Facts) => {
    if (!loaded || !chosen) return;
    const at = new Date().toISOString();
    const people = loaded.people.map((p) => (p.id === chosen ? { ...p, facts: mergeFacts(p.facts, { ...patch, at }) } : p));
    setLoaded({ ...loaded, people });
    if (loaded.signedIn) {
      fetch("/api/tools/data", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ tool: "_facts", person: chosen, data: patch }), keepalive: true }).catch(() => {});
    } else {
      const local = readLocal();
      if (chosen === "me") local.me = mergeFacts(local.me, { ...patch, at });
      else local.others = local.others.map((p) => (p.id === chosen ? { ...p, facts: mergeFacts(p.facts, { ...patch, at }) } : p));
      writeLocal(local);
    }
  }, [loaded, chosen]);

  const person = loaded?.people.find((p) => p.id === chosen) ?? null;
  const ctx = useMemo<PersonCtx | null>(() => (loaded && person ? { person, people: loaded.people, signedIn: loaded.signedIn, saveFacts } : null), [loaded, person, saveFacts]);

  if (!loaded) return <div className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-surface-2" aria-label="Loading" />;

  if (adding) return (
    <AddPerson signedIn={loaded.signedIn} onCancel={() => setAdding(false)} onAdded={(p) => {
      setLoaded({ ...loaded, people: [...loaded.people, p] });
      choose(p.id);
    }} />
  );

  if (!ctx) return <WhoPicker tool={tool} people={loaded.people} signedIn={loaded.signedIn} onPick={choose} onAdd={() => setAdding(true)} />;

  return (
    <PersonContext.Provider value={ctx}>
      {tool.forOthers && <ForBar person={ctx.person} onChange={() => choose(null)} />}
      {/* A fresh tool for each person, so nothing from one person shows for another. */}
      <div key={ctx.person.id}>{children}</div>
    </PersonContext.Provider>
  );
}

/** The thin "For: Mum · Change" line above a tool. */
function ForBar({ person, onChange }: { person: Person; onChange: () => void }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-surface py-2 pr-2 pl-3">
      <Avatar id={person.id} name={person.name} size={36} me={person.id === "me"} />
      <p className="min-w-0 flex-1 text-[14px] leading-tight">
        <span className="text-muted">For </span><span className="font-semibold">{person.id === "me" ? "you" : person.name}</span>
        <span className="block truncate text-[12px] text-subtle">{personLine(person)}</span>
      </p>
      <button type="button" onClick={onChange} className="min-h-[44px] shrink-0 rounded-full px-4 text-[13px] font-semibold text-primary hover:bg-primary-soft">Change</button>
    </div>
  );
}

function WhoPicker({ tool, people, signedIn, onPick, onAdd }: { tool: Tool; people: Person[]; signedIn: boolean; onPick: (id: string) => void; onAdd: () => void }) {
  const [last] = useState(lastChosen);
  return (
    <div>
      <StepTitle title="Who is this for?" sub={`We'll remember ${tool.name} separately for each person, and use what we already know about them.`} />
      <ul className="flex flex-col gap-2.5">
        {people.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p.id)}
              className={`flex min-h-[68px] w-full items-center gap-3 rounded-[var(--radius-lg)] border bg-surface px-3 py-2.5 text-left transition hover:border-primary active:scale-[.99] ${p.id === last ? "border-primary ring-1 ring-primary" : "border-line-strong"}`}>
              <Avatar id={p.id} name={p.name} size={44} me={p.id === "me"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15.5px] font-semibold">{p.id === "me" ? "Me" : p.name}</span>
                <span className="block truncate text-[12.5px] text-muted">{p.id === last ? "Last time · " : ""}{personLine(p)}</span>
              </span>
              <Icon name="arrowRight" size={18} strokeWidth={2.4} className="shrink-0 text-primary" />
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={onAdd} className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-line-strong text-[15px] font-semibold hover:border-primary hover:text-primary">
            <Icon name="plus" size={18} strokeWidth={2.4} />Someone else
          </button>
        </li>
      </ul>
      {!signedIn && (
        <p className="mt-4 text-center text-[12.5px] leading-5 text-subtle">
          Saved on this phone. <Link href={`/login?next=/tools/${tool.slug}`} className="font-semibold text-primary underline">Log in</Link> to keep it safe and use your Poveon check.
        </p>
      )}
    </div>
  );
}

const RELATIONS = [
  { value: "mother", label: "Mum" }, { value: "father", label: "Dad" }, { value: "spouse", label: "Partner" },
  { value: "child", label: "Child" }, { value: "grandparent", label: "Grandparent" }, { value: "sibling", label: "Sibling" }, { value: "other", label: "Other" },
] as const;
type Rel = (typeof RELATIONS)[number]["value"];

/** Add someone: to My family when signed in (stored properly, with consent), else on this phone. */
function AddPerson({ signedIn, onAdded, onCancel }: { signedIn: boolean; onAdded: (p: Person) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [relation, setRelation] = useState<Rel | null>(null);
  const [dob, setDob] = useState("");
  const [sex, setSex] = useState<"male" | "female" | null>(null);
  const [genotype, setGenotype] = useState<string>("unknown");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [max] = useState(() => new Date().toISOString().slice(0, 10));
  const ok = name.trim() && relation && sex && /^\d{4}-\d{2}-\d{2}$/.test(dob) && dob <= max && (!signedIn || consent);

  async function save() {
    if (!ok || !relation || !sex) return;
    const facts: Facts = { dob, sex, ...(genotype !== "unknown" ? { genotype: genotype as Facts["genotype"] } : {}), at: new Date().toISOString() };
    if (!signedIn) {
      const p: Person = { id: `local-${uid()}`, name: name.trim().slice(0, 40), relation, facts, statuses: {} };
      const local = readLocal();
      writeLocal({ ...local, others: [...local.others, p] });
      onAdded(p);
      return;
    }
    setError(null);
    const familyGenotype = ["AA", "AS", "AC", "SS", "SC"].includes(genotype) ? genotype : "unknown";
    const res = await fetch("/api/family", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, relation, dob, sex, genotype: familyGenotype, consent: true }) }).catch(() => null);
    const out = await res?.json().catch(() => null) as { id?: string; error?: string } | null;
    if (!res?.ok || !out?.id) { setError(out?.error ?? "We couldn't add them just now. Please try again."); return; }
    if (genotype === "CC") fetch("/api/tools/data", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ tool: "_facts", person: out.id, data: { genotype } }) }).catch(() => {});
    onAdded({ id: out.id, name: name.trim(), relation, facts, statuses: {} });
  }

  const label = "mb-2 block text-[14px] font-semibold";
  return (
    <div className="flex flex-col gap-5">
      <StepTitle title="Add someone" sub={signedIn ? "They'll be added to My family, so you can use every tool and check for them." : "Kept on this phone. Log in to keep them in your account."} />
      <div>
        <label htmlFor="p-name" className={label}>Their name</label>
        <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" placeholder="For example, Mum or Ada"
          className="h-14 w-full rounded-[var(--radius-lg)] border border-line-strong bg-surface px-4 text-[15.5px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <p className={label}>Who are they to you?</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Who are they to you?">
          {RELATIONS.map((r) => (
            <button key={r.value} type="button" role="radio" aria-checked={relation === r.value} onClick={() => setRelation(r.value)}
              className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold ${relation === r.value ? "border-primary bg-primary text-white" : "border-line-strong bg-surface hover:border-ink/40"}`}>{r.label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className={label}>Sex</p>
        <Choices label="Sex" cols={2} value={sex} onChange={setSex} options={[{ value: "female", label: "Female", icon: "female" }, { value: "male", label: "Male", icon: "male" }]} />
      </div>
      <div>
        <label htmlFor="p-dob" className={label}>Date of birth</label>
        <input id="p-dob" type="date" value={dob} max={max} min="1915-01-01" onChange={(e) => setDob(e.target.value)}
          className="h-14 w-full rounded-[var(--radius-lg)] border border-line-strong bg-surface px-4 text-[15.5px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        <p className="mt-1.5 text-[12.5px] text-subtle">Not sure of the day? Use 1 January of the year.</p>
      </div>
      <div>
        <label htmlFor="p-gen" className={label}>Genotype <span className="font-normal text-subtle">(if known)</span></label>
        <select id="p-gen" value={genotype} onChange={(e) => setGenotype(e.target.value)} className="h-14 w-full rounded-[var(--radius-lg)] border border-line-strong bg-surface px-4 text-[15.5px]">
          <option value="unknown">Don&apos;t know</option>
          {PERSON_GENOTYPES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
      {signedIn && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-lg)] bg-surface-2 p-4 text-[14px] leading-6">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-primary" />
          <span>{relation === "child" ? "I'm their parent or guardian, and I'll use this to look after their health." : "They know I'm adding them and agree that I can keep their health information here."}</span>
        </label>
      )}
      {error && <p role="alert" className="rounded-[var(--radius-lg)] bg-act-bg p-3 text-[14px] text-act-text">{error}</p>}
      <Button disabled={!ok} iconRight="arrowRight" onClick={save}>Add and continue</Button>
      <button type="button" onClick={onCancel} className="min-h-[44px] text-[14px] font-semibold text-muted underline">Back</button>
    </div>
  );
}
