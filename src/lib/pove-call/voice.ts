import "server-only";

/** Turn a short recording into text with ElevenLabs (the newer, faster model first). "" if nothing was heard. Null if it failed. */
export async function transcribe(audio: Blob): Promise<string | null> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  for (const model of ["scribe_v2", "scribe_v1"]) {
    const out = new FormData();
    out.append("model_id", model);
    out.append("tag_audio_events", "false");
    out.append("file", audio, "speech.webm");
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: out, signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (r?.ok) return String(((await r.json().catch(() => ({}))) as { text?: string }).text ?? "").trim();
    console.error("[dr-pove listen]", model, r?.status);
  }
  return null;
}
