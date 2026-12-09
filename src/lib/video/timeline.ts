/**
 * A video is a list of voice clips on a timeline, each belonging to a scene. The browser draws the
 * scene for the current moment and plays the clips at their times, so nothing is rendered or stored
 * per person.
 */
import manifest from "./voice-manifest.json";

type Manifest = { summary: Record<string, { d: number; fp: string }>; cards: Record<string, { d: number; fp: string }> };
const MAN = manifest as Manifest;

export type Clip = { src: string | null; dur: number };
/** One sentence on screen as a caption, made of one or more clips. */
export type Line = { scene: string; text: string; clips: Clip[]; pause?: number };
export type Placed = { scene: string; text: string; at: number; end: number };
export type Timeline = { lines: Placed[]; clips: { src: string; at: number }[]; scenes: Record<string, [number, number]>; duration: number };

/** A reasonable reading time when a clip has no recording (about 2.6 words a second). */
export const readTime = (text: string) => Math.max(0.8, text.trim().split(/\s+/).length / 2.6);

/** A recorded clip, or a silent one of the right length if it hasn't been recorded. */
export function clip(group: "summary" | "cards", key: string, text: string, fp?: string): Clip {
  const m = MAN[group]?.[key];
  if (m && (!fp || m.fp === fp)) return { src: `/voice/${group}/${key}.mp3`, dur: m.d };
  return { src: null, dur: readTime(text) };
}

const IN_LINE = 0.06;

export function layout(lines: Line[], opts: { start?: number; tail?: number } = {}): Timeline {
  let t = opts.start ?? 0.5;
  const placed: Placed[] = [], clips: Timeline["clips"] = [], scenes: Timeline["scenes"] = {};
  lines.forEach((ln, i) => {
    const prev = lines[i - 1];
    if (prev) t += prev.scene === ln.scene ? 0.4 : 0.75;
    if (!scenes[ln.scene]) scenes[ln.scene] = [Math.max(0, t - 0.35), t];
    const at = t;
    ln.clips.forEach((c, j) => { if (c.src) clips.push({ src: c.src, at: t }); t += c.dur + (j < ln.clips.length - 1 ? IN_LINE : 0); });
    t += ln.pause ?? 0;
    placed.push({ scene: ln.scene, text: ln.text, at, end: t });
    scenes[ln.scene][1] = t;
  });
  const duration = t + (opts.tail ?? 1.6);
  // Each scene lasts until the next one starts; the last one until the end.
  const order = Object.entries(scenes).sort((a, b) => a[1][0] - b[1][0]);
  order.forEach(([k], i) => { scenes[k][1] = i < order.length - 1 ? order[i + 1][1][0] : duration; });
  return { lines: placed, clips, scenes, duration };
}

/** 0 → 1 as t moves from a to b, clamped. */
export const prog = (t: number, a: number, b: number) => (b <= a ? (t >= b ? 1 : 0) : Math.min(1, Math.max(0, (t - a) / (b - a))));
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const back = (x: number) => { const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
