"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
import { AdultRunner } from "@/components/family/adult-runner";
import type { Member } from "@/lib/family/members";
import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";

export function InviteCheck({ token, member }: { token: string; member: Pick<Member, "name" | "dob" | "sex"> }) {
  const [agreed, setAgreed] = useState(false);
  const [tick, setTick] = useState(false);
  async function submit(answers: Answers) {
    const r = await fetch(`/api/family/invite/${encodeURIComponent(token)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers, consent: true }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) return { error: j?.error ?? "Couldn't send. Please check your connection and try again." };
    return { result: j.result as Results };
  }
  if (!agreed) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="text-[28.5px] leading-[1.1] font-bold">Hi {member.name}, someone who loves you set this up</h1>
        <p className="text-[15.5px] text-muted">A 6-minute health check: heart, blood pressure, blood sugar, kidneys, weight, sleep and more. You see your results straight away.</p>
        <ul className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-[14px]">
          <li>Your results are saved for the family member who sent this link, so they can help you look after your health.</li>
          <li>Answers about how you feel (wellbeing, mood and worry) are shown only to you. They are not saved or shared.</li>
          <li>It&apos;s an estimate to help you decide what to do next, not a diagnosis.</li>
        </ul>
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" checked={tick} onChange={(e) => setTick(e.target.checked)} />
          <span>I&apos;m {member.name} and I agree to share my results with the family member who sent this link.</span>
        </label>
        <Button disabled={!tick} onClick={() => setAgreed(true)} iconRight="arrowRight">Start</Button>
      </section>
    );
  }
  return <AdultRunner member={member} mode="link" submit={submit} submitLabel="See my results" />;
}
