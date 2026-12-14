export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { liveChallenges } from "@/lib/challenges/live";
import { toolBySlug } from "@/lib/tools/registry";
import { Challenges } from "./challenges";

const tool = toolBySlug("challenges")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default async function Page() {
  // The cards come from the server so a doctor's edits, approvals and hidden cards apply.
  const list = await liveChallenges();
  return <ToolPage tool={tool}><Challenges list={list} /></ToolPage>;
}
