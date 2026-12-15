import Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { allow } from "@/lib/pove-call/limit";
import { patientContext } from "@/lib/pove-call/brief";
import { CHAT_PROMPT } from "@/lib/pove-call/prompt";
import { updateMemory } from "@/lib/pove-call/memory";
import { looksUrgent } from "@/lib/doctors/util";
import { currentUser } from "@/lib/supabase/server";
import type { Turn } from "@/lib/pove-call/util";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-opus-5-5";
type Msg = { role: "user" | "assistant"; text: string };

/**
 * Chat with Dr Pove about your results (Results page). Send the conversation so far; the reply
 * streams back as JSON lines. Dr Pove reads the same picture of the patient as on a call, and every
 * few messages his notes on them are updated with what was said.
 */
export async function POST(req: Request) {
  const u = await currentUser().catch(() => null);
  if (!u) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "Dr Pove isn't switched on yet." }, { status: 503 });
  const b = (await req.json().catch(() => null)) as { messages?: Msg[] } | null;
  const msgs = (Array.isArray(b?.messages) ? b!.messages : [])
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.text === "string" && m.text.trim())
    .slice(-16).map((m) => ({ role: m.role, text: m.text.trim().slice(0, 1200) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return Response.json({ error: "Please type a question." }, { status: 400 });
  if (msgs[msgs.length - 1].text.length > 600) return Response.json({ error: "Please keep it a little shorter." }, { status: 400 });
  if (!allow(`chat:${u.id}`, 40, 24 * 60 * 60_000)) return Response.json({ error: "You've asked a lot today. Please come back tomorrow, or call Dr Pove." }, { status: 429 });
  const urgent = looksUrgent(msgs[msgs.length - 1].text);
  const context = await patientContext(u.id, `chat:${u.id}`).catch(() => "");
  while (msgs[0]?.role === "assistant") msgs.shift();

  // When the reply is done: every third question, fold the chat into Dr Pove's notes on them.
  let finish: (t: Turn[] | null) => void = () => undefined;
  const finished = new Promise<Turn[] | null>((r) => { finish = r; });
  after(async () => { const t = await finished; if (t) await updateMemory(u.id, { transcript: t }).catch(() => undefined); });

  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctrl) {
      let full = "";
      try {
        const stream = new Anthropic({ maxRetries: 1, timeout: 45_000 }).beta.messages.stream({
          model: MODEL, max_tokens: 600,
          cache_control: { type: "ephemeral" },
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
          system: [{ type: "text", text: CHAT_PROMPT }, ...(context ? [{ type: "text" as const, text: context, cache_control: { type: "ephemeral" as const } }] : [])],
          messages: [
            ...msgs.map((m) => ({ role: m.role, content: m.text })),
            ...(urgent ? [{ role: "system" as const, content: "The patient's last message may describe an emergency. Unless it clearly is not, tell them to call 112 or go to the nearest hospital now." }] : []),
          ],
        });
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") { full += ev.delta.text; ctrl.enqueue(enc.encode(JSON.stringify({ t: ev.delta.text }) + "\n")); }
        }
        const fin = await stream.finalMessage();
        if (fin.stop_reason === "refusal" && !full) full = "";
      } catch (e) { console.error("[dr-pove chat]", (e as Error).message); }
      if (!full.trim()) {
        const fallback = urgent ? "What you describe could be serious. Please call 112 or go to the nearest hospital now." : "Sorry, I couldn't answer that just now. Please try again in a moment.";
        ctrl.enqueue(enc.encode(JSON.stringify({ t: fallback }) + "\n"));
      }
      ctrl.enqueue(enc.encode(JSON.stringify({ done: true }) + "\n"));
      ctrl.close();
      const asked = msgs.filter((m) => m.role === "user").length;
      const now = new Date().toISOString();
      finish(full.trim() && asked % 3 === 0 ? [...msgs, { role: "assistant" as const, text: full }].map((m) => ({ role: m.role, text: m.text, at: now })) : null);
    },
  });
  req.signal.addEventListener("abort", () => finish(null));
  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
