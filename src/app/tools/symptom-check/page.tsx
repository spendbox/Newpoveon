import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/shell";
import { toolBySlug } from "@/lib/tools/registry";
import { SymptomCheck } from "./symptom-check";

const tool = toolBySlug("symptom-check")!;
export const metadata: Metadata = { title: `${tool.name}: ${tool.tagline}`, description: tool.why };

export default function Page() {
  return <ToolPage tool={tool}><SymptomCheck /></ToolPage>;
}
