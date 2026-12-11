import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { HeartRewind } from "./heart-rewind";

const tool = toolBySlug("heart-rewind")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default function Page() {
  return <ToolPage tool={tool}><HeartRewind /></ToolPage>;
}
