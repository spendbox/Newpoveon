import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { LabExplainer } from "./lab-explainer";

const tool = toolBySlug("lab-explainer")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default function Page() {
  return <ToolPage tool={tool}><LabExplainer /></ToolPage>;
}
