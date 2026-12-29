/**
 * Deterministic chant scoring. Measurements in, scores + structured errors out.
 * Weights live here so they can be calibrated against teacher-graded recordings.
 */
import { analyse, dtw, pitchAtNuclei, type AudioFeatures } from "@/lib/chant-analysis";
import { compareText, syllabify, type Syllable } from "@/lib/chant-prosody";

export const WEIGHTS = {
  overall: { pronunciation: 0.4, rhythm: 0.3, svara: 0.3 },
  pronunciation: { letters: 0.5, vowelLength: 0.3, words: 0.2 },
  rhythm: { proportions: 0.6, pauses: 0.25, tempo: 0.15 },
};

export type Severity = "low" | "medium" | "high" | "critical";
export type ChantError = {
  category: "pronunciation" | "rhythm" | "svara" | "recording";
  issue: string;
  severity: Severity;
  message: string;
  /** Index into the chant's syllables, when the issue is local. */
  syllable?: number;
};

export type SvaraMark = "udatta" | "anudatta" | "svarita";
export type SvaraMethod = "marks" | "reference" | "steadiness";

export type ChantScore = {
  overall: number;
  pronunciation: number;
  rhythm: number;
  svara: number;
  svaraMethod: SvaraMethod;
  transcriptUsed: boolean;
  errors: ChantError[];
  syllables: Syllable[];
  durationS: number;
};

const SEV_RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

function corr(a: number[], b: number[]) {
  const ma = mean(a);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i]! - ma) * (b[i]! - mb);
    da += (a[i]! - ma) ** 2;
    db += (b[i]! - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

const MARK_TARGET: Record<SvaraMark, number> = { udatta: 1, svarita: 0.4, anudatta: -1 };

export function scoreChant(input: {
  iast: string;
  features: AudioFeatures;
  transcript?: string | null;
  svaraMarks?: (SvaraMark | null)[] | null;
  reference?: AudioFeatures | null;
}): ChantScore {
  const { features: f } = input;
  const syl = syllabify(input.iast);
  const errors: ChantError[] = [];

  if (f.voicedS < 1.5 || f.nuclei.length < 3) {
    return {
      overall: 0, pronunciation: 0, rhythm: 0, svara: 0, svaraMethod: "steadiness",
      transcriptUsed: false, syllables: syl, durationS: f.durationS,
      errors: [{ category: "recording", issue: "too_quiet", severity: "critical",
        message: "We could barely hear you. Hold the phone closer and chant the full mantra." }],
    };
  }

  // ---- Rhythm: align expected mātrā proportions with observed syllable lengths.
  const userDur = f.nuclei.map((t, i) => (f.nuclei[i + 1] ?? f.end) - t);
  const expTotal = syl.reduce((s, x) => s + x.weight, 0) || 1;
  const usrTotal = userDur.reduce((s, x) => s + x, 0) || 1;
  const expN = syl.map((s) => s.weight / expTotal);
  const usrN = userDur.map((d) => d / usrTotal);
  // Sequence lengths differ, so compare relative to each sequence's mean.
  const expR = expN.map((v) => v * syl.length);
  const usrR = usrN.map((v) => v * userDur.length);
  const path = dtw(expR, usrR, (a, b) => Math.abs(Math.log(Math.max(b, 0.15) / a)));
  const pathErr = mean(path.map(([i, j]) => Math.abs(Math.log(Math.max(usrR[j]!, 0.15) / expR[i]!))));
  const countPenalty = Math.abs(userDur.length - syl.length) / Math.max(syl.length, 1);
  const proportions = clamp(100 * Math.exp(-1.1 * pathErr) - 40 * countPenalty);

  // Pauses at daṇḍas: expected fraction through the chant vs. detected gaps.
  const expPauses: { at: number; syllable: number }[] = [];
  let acc = 0;
  syl.forEach((s, i) => {
    acc += s.weight;
    if (s.pauseAfter) expPauses.push({ at: acc / expTotal, syllable: i });
  });
  const span = Math.max(f.end - f.start, 0.1);
  const gotPauses = f.pauses.map(([a, b]) => ((a + b) / 2 - f.start) / span);
  let matched = 0;
  for (const p of expPauses) {
    if (gotPauses.some((g) => Math.abs(g - p.at) < 0.1)) matched++;
    else
      errors.push({ category: "rhythm", issue: "pause_missing", severity: "medium", syllable: p.syllable,
        message: `Pause a beat at the daṇḍa after “${syl[p.syllable]!.text}”.` });
  }
  const pauses = expPauses.length ? (100 * matched) / expPauses.length : 100;

  // Tempo steadiness: syllable rate across quarters of the chant.
  const q = [0, 1, 2, 3].map((k) => {
    const a = f.start + (span * k) / 4;
    const b = a + span / 4;
    return f.nuclei.filter((t) => t >= a && t < b).length;
  });
  const qm = mean(q);
  const cv = qm ? Math.sqrt(mean(q.map((v) => (v - qm) ** 2))) / qm : 1;
  const tempo = clamp(100 * Math.exp(-2 * cv));
  if (cv > 0.35)
    errors.push({ category: "rhythm", issue: "tempo_unsteady", severity: "low",
      message: q[3]! > q[0]! ? "You sped up towards the end — keep one even pace." : "Your pace slowed and quickened — keep one even laya." });

  const rw = WEIGHTS.rhythm;
  const rhythm = clamp(proportions * rw.proportions + pauses * rw.pauses + tempo * rw.tempo);

  // ---- Vowel length: guru syllables should be held ~2× laghu.
  const heavy: number[] = [];
  const light: number[] = [];
  for (const [i, j] of path) (syl[i]!.weight === 2 ? heavy : light).push(usrR[j]!);
  const ratio = light.length && heavy.length ? mean(heavy) / mean(light) : 1.8;
  const vowelLength = clamp(100 * Math.exp(-1.5 * Math.abs(Math.log(ratio / 1.8))));
  const lightMean = mean(light) || 1;
  const flagged = new Set<number>();
  for (const [i, j] of path) {
    const s = syl[i]!;
    if (s.longVowel && usrR[j]! < lightMean * 1.25 && !flagged.has(i) && flagged.size < 3) {
      flagged.add(i);
      errors.push({ category: "pronunciation", issue: "vowel_too_short", severity: "medium", syllable: i,
        message: `Lengthen the “${s.vowel}” in “${s.text}” — hold it for two beats.` });
    }
  }

  // ---- Text match from the transcript (when available).
  let pronunciation: number;
  const transcriptUsed = !!input.transcript?.trim();
  if (transcriptUsed) {
    const diff = compareText(input.iast, input.transcript!);
    const pw = WEIGHTS.pronunciation;
    pronunciation = clamp(diff.letterScore * pw.letters + vowelLength * pw.vowelLength + diff.wordScore * pw.words);
    if (diff.wordScore < 80)
      errors.push({ category: "pronunciation", issue: "words_missing", severity: diff.wordScore < 50 ? "critical" : "high",
        message: "Some words were missed or unclear — chant every word of the mantra." });
    const sib = diff.issues.find((x) => x.kind === "sibilant");
    if (sib)
      errors.push({ category: "pronunciation", issue: "wrong_sibilant", severity: "high",
        message: `“${sib.expected}” sounded like “${sib.heard}” — ś is soft (palate), ṣ is curled (retroflex), s is dental.` });
    const asp = diff.issues.find((x) => x.kind === "aspiration");
    if (asp)
      errors.push({ category: "pronunciation", issue: "aspiration", severity: "medium",
        message: `Give “${asp.expected}” its breath — it should sound different from “${asp.heard}”.` });
  } else {
    pronunciation = vowelLength;
  }

  // ---- Svara.
  const userPitch = pitchAtNuclei(f);
  let svaraMethod: SvaraMethod = "steadiness";
  let svara: number;
  const marks = input.svaraMarks?.length ? input.svaraMarks : null;
  if (marks || input.reference) {
    let target: number[];
    if (marks) {
      svaraMethod = "marks";
      target = syl.map((_, i) => MARK_TARGET[(marks[i] ?? "anudatta") as SvaraMark] ?? 0);
    } else {
      svaraMethod = "reference";
      const rp = pitchAtNuclei(input.reference!);
      target = syl.map((_, i) => rp[Math.round((i * (rp.length - 1)) / Math.max(syl.length - 1, 1))] ?? 0);
    }
    const a: number[] = [];
    const b: number[] = [];
    const seen = new Set<number>();
    for (const [i, j] of path) {
      if (seen.has(i) || Number.isNaN(userPitch[j]!) || Number.isNaN(target[i]!)) continue;
      seen.add(i);
      a.push(target[i]!);
      b.push(userPitch[j]!);
    }
    const r = a.length > 3 ? corr(a, b) : 0;
    svara = clamp(50 + 50 * r);
    if (r < 0.2)
      errors.push({ category: "svara", issue: "contour_mismatch", severity: r < 0 ? "critical" : "high",
        message: marks ? "Raise the voice on udātta and drop it on anudātta syllables." : "Follow the reference recitation's rise and fall more closely." });
  } else {
    // Steadiness: frame-to-frame pitch wobble within voiced runs.
    const jumps: number[] = [];
    for (let k = 1; k < f.pitchSt.length; k++) {
      const x = f.pitchSt[k - 1]!;
      const y = f.pitchSt[k]!;
      if (!Number.isNaN(x) && !Number.isNaN(y)) jumps.push(Math.abs(y - x));
    }
    const wobble = mean(jumps);
    svara = clamp(100 * Math.exp(-wobble / 0.9));
    if (wobble > 0.6)
      errors.push({ category: "svara", issue: "pitch_unsteady", severity: "medium",
        message: "Keep your voice on a steady base note — let each syllable settle before moving on." });
  }

  const ow = WEIGHTS.overall;
  const overall = clamp(pronunciation * ow.pronunciation + rhythm * ow.rhythm + svara * ow.svara);
  errors.sort((x, y) => SEV_RANK[y.severity] - SEV_RANK[x.severity]);
  return { overall, pronunciation, rhythm, svara, svaraMethod, transcriptUsed, errors, syllables: syl, durationS: f.durationS };
}

export { analyse };

export function templateTips(score: ChantScore): string[] {
  const top = score.errors.slice(0, 2).map((e) => e.message);
  if (top.length) return top;
  return ["Beautifully done. Keep the same steady laya and clear vowels in your next round."];
}

/** Parse admin-entered svara marks: "U A S A …" or JSON array. */
export function parseSvaraMarks(raw: unknown): SvaraMark[] | null {
  if (!raw) return null;
  const arr = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[\s,]+/) : null;
  if (!arr) return null;
  const map: Record<string, SvaraMark> = { u: "udatta", udatta: "udatta", a: "anudatta", anudatta: "anudatta", s: "svarita", svarita: "svarita" };
  const out = arr.map((x) => map[String(x).toLowerCase()] ?? "anudatta");
  return out.length ? out : null;
}
