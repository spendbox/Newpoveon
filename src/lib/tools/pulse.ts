/**
 * Heart rate from a fingertip on the phone camera (photoplethysmography, "PPG").
 * Each heartbeat pushes blood into the fingertip, which makes the red channel of the camera image
 * slightly darker. We take the average redness of each frame, remove the slow drift, smooth it, find
 * the beats and use the middle gap between beats.
 *
 * This is a wellness reading, not a medical device. It is checked against signals with a known rate
 * in pulse.test.ts.
 */

export interface Sample { t: number; v: number } // t in seconds, v = mean red value of the frame

export interface PulseResult {
  bpm: number;
  /** 0–1: how regular the beats were. Below 0.6 we ask to try again. */
  quality: number;
  beats: number;
}

function movingAverage(xs: number[], n: number): number[] {
  const out = new Array<number>(xs.length);
  let sum = 0;
  const half = Math.floor(n / 2);
  // Centred window, shrinking at the edges.
  const pre = [0];
  for (const x of xs) pre.push((sum += x));
  for (let i = 0; i < xs.length; i++) {
    const a = Math.max(0, i - half), b = Math.min(xs.length, i + half + 1);
    out[i] = (pre[b] - pre[a]) / (b - a);
  }
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Frames per second of the samples. */
export function sampleRate(samples: Sample[]): number {
  if (samples.length < 2) return 0;
  return (samples.length - 1) / (samples[samples.length - 1].t - samples[0].t);
}

/**
 * Estimate beats per minute. Needs at least ~8 seconds of samples.
 * Returns null when there isn't a clear, steady pulse (finger moved, not covering the camera...).
 */
export function estimateBpm(samples: Sample[]): PulseResult | null {
  const fps = sampleRate(samples);
  if (samples.length < 40 || fps < 8) return null;
  // Blood makes the image darker, so beats are dips: flip the sign so beats become peaks.
  const raw = samples.map((s) => -s.v);
  const trend = movingAverage(raw, Math.max(3, Math.round(fps * 1.2)));
  const detrended = raw.map((x, i) => x - trend[i]);
  const smooth = movingAverage(detrended, Math.max(1, Math.round(fps * 0.12)));

  // Peaks: higher than neighbours within 0.3 s, above a small threshold, at least 0.33 s apart (≤ 180 bpm).
  const win = Math.max(1, Math.round(fps * 0.3));
  const spread = Math.sqrt(smooth.reduce((s, x) => s + x * x, 0) / smooth.length);
  if (spread === 0) return null;
  const peaks: number[] = [];
  for (let i = win; i < smooth.length - win; i++) {
    if (smooth[i] < spread * 0.3) continue;
    let top = true;
    for (let k = i - win; k <= i + win; k++) if (smooth[k] > smooth[i]) { top = false; break; }
    if (top && (!peaks.length || samples[i].t - samples[peaks[peaks.length - 1]].t >= 0.33)) peaks.push(i);
  }
  if (peaks.length < 5) return null;
  const gaps = peaks.slice(1).map((p, i) => samples[p].t - samples[peaks[i]].t).filter((g) => g >= 0.33 && g <= 2);
  if (gaps.length < 4) return null;
  const m = median(gaps);
  // Regularity: share of gaps within 20% of the median.
  const steady = gaps.filter((g) => Math.abs(g - m) <= m * 0.2).length / gaps.length;
  const bpm = Math.round(60 / m);
  if (bpm < 40 || bpm > 180) return null;
  return { bpm, quality: Math.round(steady * 100) / 100, beats: peaks.length };
}

/** Beats per minute from taps (one tap per beat). Uses the middle gap, ignoring missed or double taps. */
export function bpmFromTaps(times: number[]): number | null {
  if (times.length < 6) return null;
  const gaps = times.slice(1).map((t, i) => t - times[i]).filter((g) => g >= 0.3 && g <= 2);
  if (gaps.length < 5) return null;
  const bpm = Math.round(60 / median(gaps));
  return bpm >= 40 && bpm <= 180 ? bpm : null;
}

/** Is a finger covering the camera? A covered, lit lens is mostly red and fairly bright. */
export function fingerOn(r: number, g: number, b: number): boolean {
  return r > 60 && r > g * 1.4 && r > b * 1.4;
}
