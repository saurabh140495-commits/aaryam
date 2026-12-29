/**
 * Browser-side signal analysis for a chant recording: loudness envelope,
 * voice activity, syllable nuclei, pauses and a relative pitch contour.
 * Deterministic — the same audio always yields the same measurements.
 */

export type AudioFeatures = {
  durationS: number;
  voicedS: number;
  /** Times (s) of syllable nuclei (loudness peaks inside voiced regions). */
  nuclei: number[];
  /** Silent gaps longer than 300 ms inside the chant: [start, end] seconds. */
  pauses: [number, number][];
  /** Per-frame pitch in semitones relative to the speaker's median; NaN if unvoiced. */
  pitchSt: Float32Array;
  hopS: number;
  /** First and last voiced time. */
  start: number;
  end: number;
};

const HOP = 0.01;
const WIN = 0.04;

export async function decodeToMono(blob: Blob): Promise<{ data: Float32Array; sr: number }> {
  const buf = await blob.arrayBuffer();
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(buf);
    const ch0 = audio.getChannelData(0);
    if (audio.numberOfChannels === 1) return { data: new Float32Array(ch0), sr: audio.sampleRate };
    const ch1 = audio.getChannelData(1);
    const out = new Float32Array(ch0.length);
    for (let i = 0; i < out.length; i++) out[i] = (ch0[i]! + ch1[i]!) / 2;
    return { data: out, sr: audio.sampleRate };
  } finally {
    void ctx.close();
  }
}

function percentile(arr: number[], p: number) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))] ?? 0;
}

/** Autocorrelation pitch estimate for one frame (Hz) or 0 when aperiodic. */
function pitchOf(frame: Float32Array, sr: number): number {
  const minLag = Math.floor(sr / 500);
  const maxLag = Math.floor(sr / 70);
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i]! * frame[i]!;
  if (energy < 1e-6) return 0;
  let best = 0;
  let bestLag = 0;
  for (let lag = minLag; lag <= maxLag && lag < frame.length; lag++) {
    let s = 0;
    for (let i = 0; i + lag < frame.length; i++) s += frame[i]! * frame[i + lag]!;
    if (s > best) {
      best = s;
      bestLag = lag;
    }
  }
  return best / energy > 0.45 && bestLag ? sr / bestLag : 0;
}

export function analyse(data: Float32Array, sr: number): AudioFeatures {
  const hop = Math.round(HOP * sr);
  const win = Math.round(WIN * sr);
  const frames = Math.max(0, Math.floor((data.length - win) / hop));
  const db: number[] = new Array(frames);
  for (let f = 0; f < frames; f++) {
    let s = 0;
    const o = f * hop;
    for (let i = 0; i < win; i++) s += data[o + i]! * data[o + i]!;
    db[f] = 10 * Math.log10(s / win + 1e-10);
  }
  // Smooth envelope (~50 ms).
  const sm = db.map((_, i) => {
    let s = 0;
    let c = 0;
    for (let k = -2; k <= 2; k++) if (db[i + k] !== undefined) (s += db[i + k]!), c++;
    return s / c;
  });
  const floor = percentile(sm, 0.1);
  const top = percentile(sm, 0.95);
  const thr = floor + Math.max(6, (top - floor) * 0.3);
  const voiced = sm.map((v) => v > thr);

  // Syllable nuclei: local maxima with ≥3 dB dip on both sides, ≥90 ms apart.
  const nuclei: number[] = [];
  let lastPeak = -1e9;
  for (let i = 2; i < sm.length - 2; i++) {
    if (!voiced[i] || !(sm[i]! >= sm[i - 1]! && sm[i]! > sm[i + 1]!)) continue;
    let l = i;
    let lmin = sm[i]!;
    while (l > 0 && i - l < 25) lmin = Math.min(lmin, sm[--l]!);
    let r = i;
    let rmin = sm[i]!;
    while (r < sm.length - 1 && r - i < 25) rmin = Math.min(rmin, sm[++r]!);
    if (sm[i]! - Math.max(lmin, rmin) < 2.5) continue;
    const t = i * HOP;
    if (t - lastPeak < 0.09) {
      if (sm[i]! > sm[Math.round(lastPeak / HOP)]!) nuclei[nuclei.length - 1] = t, (lastPeak = t);
      continue;
    }
    nuclei.push(t);
    lastPeak = t;
  }

  const firstV = voiced.indexOf(true);
  const lastV = voiced.lastIndexOf(true);
  const pauses: [number, number][] = [];
  let run = -1;
  for (let i = Math.max(firstV, 0); i <= lastV; i++) {
    if (!voiced[i]) {
      if (run < 0) run = i;
    } else if (run >= 0) {
      if ((i - run) * HOP >= 0.3) pauses.push([run * HOP, i * HOP]);
      run = -1;
    }
  }

  // Pitch on voiced frames (every frame, 40 ms window).
  const hz = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    if (!voiced[f]) continue;
    hz[f] = pitchOf(data.subarray(f * hop, f * hop + win), sr);
  }
  const valid = [...hz].filter((v) => v > 0);
  const med = valid.length ? percentile(valid, 0.5) : 0;
  const pitchSt = new Float32Array(frames).fill(NaN);
  for (let f = 0; f < frames; f++) {
    if (hz[f]! > 0 && med) {
      const st = 12 * Math.log2(hz[f]! / med);
      if (Math.abs(st) < 12) pitchSt[f] = st; // drop octave errors
    }
  }

  return {
    durationS: data.length / sr,
    voicedS: voiced.filter(Boolean).length * HOP,
    nuclei,
    pauses,
    pitchSt,
    hopS: HOP,
    start: Math.max(firstV, 0) * HOP,
    end: Math.max(lastV, 0) * HOP,
  };
}

/** Median relative pitch around each nucleus (±60 ms). */
export function pitchAtNuclei(f: AudioFeatures): number[] {
  return f.nuclei.map((t) => {
    const c = Math.round(t / f.hopS);
    const vals: number[] = [];
    for (let k = c - 6; k <= c + 6; k++) {
      const v = f.pitchSt[k];
      if (v !== undefined && !Number.isNaN(v)) vals.push(v);
    }
    return vals.length ? percentile(vals, 0.5) : NaN;
  });
}

/**
 * Band-constrained DTW between an expected sequence and an observed one.
 * Returns pairs [expectedIndex, observedIndex].
 */
export function dtw(a: number[], b: number[], cost: (x: number, y: number) => number): [number, number][] {
  const n = a.length;
  const m = b.length;
  if (!n || !m) return [];
  const band = Math.max(Math.abs(n - m) + 3, Math.ceil(Math.max(n, m) * 0.25));
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  D[0]![0] = 0;
  for (let i = 1; i <= n; i++) {
    const center = Math.round((i * m) / n);
    for (let j = Math.max(1, center - band); j <= Math.min(m, center + band); j++) {
      const c = cost(a[i - 1]!, b[j - 1]!);
      D[i]![j] = c + Math.min(D[i - 1]![j - 1]!, D[i - 1]![j]! + 0.3, D[i]![j - 1]! + 0.3);
    }
  }
  const path: [number, number][] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const diag = D[i - 1]![j - 1]!;
    const up = D[i - 1]![j]!;
    const left = D[i]![j - 1]!;
    if (diag <= up && diag <= left) i--, j--;
    else if (up < left) i--;
    else j--;
  }
  return path.reverse();
}
