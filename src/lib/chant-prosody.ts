/**
 * Chant text → syllables with mātrā weight (laghu = 1, guru = 2) and daṇḍa
 * pause positions, derived from the IAST transliteration so every chant gets
 * an expected rhythm without hand annotation.
 */

export type Syllable = {
  text: string;
  /** 1 = laghu (short), 2 = guru (long). */
  weight: 1 | 2;
  /** Guru because of a long vowel (vs. because of a following cluster/ṃ/ḥ). */
  longVowel: boolean;
  vowel: string;
  word: number;
  /** A daṇḍa / line pause is expected right after this syllable. */
  pauseAfter: boolean;
};

const VOWELS = ["ai", "au", "a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ", "ḷ", "ḹ", "e", "o"];
const LONG = new Set(["ā", "ī", "ū", "ṝ", "ḹ", "e", "ai", "o", "au"]);
const ASPIRATES = ["kh", "gh", "ch", "jh", "ṭh", "ḍh", "th", "dh", "ph", "bh"];
const CODA_MARKS = new Set(["ṃ", "ṁ", "ḥ", "m̐"]);

/** Split IAST into phone tokens. Non-letters other than daṇḍa become word breaks. */
export function phones(iast: string): string[] {
  const s = iast.normalize("NFC").toLowerCase();
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const two = s.slice(i, i + 2);
    const ch = s[i]!;
    if (ch === "|" || ch === "।" || ch === "॥") {
      if (out[out.length - 1] !== "|") out.push("|");
      i++;
    } else if (ASPIRATES.includes(two) || two === "ai" || two === "au") {
      out.push(two);
      i += 2;
    } else if (/[\p{L}]/u.test(ch)) {
      // Combining marks (e.g. ṁ written as m + U+0307) are already NFC-composed.
      out.push(ch);
      i++;
    } else {
      if (out.length && out[out.length - 1] !== " " && out[out.length - 1] !== "|") out.push(" ");
      i++;
    }
  }
  return out;
}

const isVowel = (p: string) => VOWELS.includes(p);

export function syllabify(iast: string): Syllable[] {
  const ps = phones(iast.replace(/\bo[mṃṁ]\b/giu, "oṃ"));
  const syl: Syllable[] = [];
  let onset = "";
  let word = 0;
  let pendingCluster: string[] = [];
  let crossAt = -1;

  const flushCluster = () => {
    // Consonants before a word gap stay with the previous word; otherwise all but
    // the last consonant close the previous syllable. Either way a cluster makes it heavy.
    const split = crossAt >= 0 ? crossAt : Math.max(pendingCluster.length - 1, 0);
    if (syl.length) {
      const prev = syl[syl.length - 1]!;
      prev.text += pendingCluster.slice(0, split).join("");
      if (pendingCluster.length > 1) prev.weight = 2;
      onset = pendingCluster.slice(split).join("");
    } else onset = pendingCluster.join("");
    pendingCluster = [];
    crossAt = -1;
  };

  for (const p of ps) {
    if (p === "|") {
      if (pendingCluster.length && syl.length) {
        syl[syl.length - 1]!.text += pendingCluster.join("");
        syl[syl.length - 1]!.weight = 2;
      }
      pendingCluster = [];
      if (syl.length) syl[syl.length - 1]!.pauseAfter = true;
      word++;
      continue;
    }
    if (p === " ") {
      if (crossAt < 0) crossAt = pendingCluster.length;
      word++;
      continue;
    }
    if (CODA_MARKS.has(p)) {
      if (syl.length) {
        syl[syl.length - 1]!.text += p;
        syl[syl.length - 1]!.weight = 2;
      }
      continue;
    }
    if (isVowel(p)) {
      flushCluster();
      syl.push({
        text: onset + p,
        weight: LONG.has(p) ? 2 : 1,
        longVowel: LONG.has(p),
        vowel: p,
        word,
        pauseAfter: false,
      });
      onset = "";
    } else {
      pendingCluster.push(p);
    }
  }
  if (pendingCluster.length && syl.length) {
    syl[syl.length - 1]!.text += pendingCluster.join("");
    syl[syl.length - 1]!.weight = 2;
  }
  if (syl.length) syl[syl.length - 1]!.pauseAfter = false; // end of chant isn't an internal pause
  return syl;
}

// ---------- Devanagari → IAST (for transcripts that come back in script) ----------

const DV_VOW: Record<string, string> = {
  "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū", "ऋ": "ṛ", "ॠ": "ṝ",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऌ": "ḷ",
};
const DV_MATRA: Record<string, string> = {
  "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ṛ", "ॄ": "ṝ",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};
const DV_CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ", "च": "c", "छ": "ch", "ज": "j",
  "झ": "jh", "ञ": "ñ", "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ", "त": "t",
  "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "ph", "ब": "b", "भ": "bh",
  "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
  "ळ": "ḷ",
};

export function devanagariToIast(s: string): string {
  let out = "";
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    const next = chars[i + 1];
    if (DV_CONS[c]) {
      out += DV_CONS[c];
      if (next === "्") i++;
      else if (next && DV_MATRA[next]) {
        out += DV_MATRA[next];
        i++;
      } else out += "a";
    } else if (DV_VOW[c]) out += DV_VOW[c];
    else if (c === "ं") out += "ṃ";
    else if (c === "ँ") out += "ṃ";
    else if (c === "ः") out += "ḥ";
    else if (c === "ॐ") out += "oṃ";
    else if (c === "।" || c === "॥") out += " | ";
    else if (c === "़" || c === "ऽ") continue;
    else out += c;
  }
  return out;
}

// ---------- Text comparison ----------

const SIBILANT = new Set(["s", "ś", "ṣ"]);
const PAIRS: [string, string][] = [
  ["a", "ā"], ["i", "ī"], ["u", "ū"], ["ṛ", "ṝ"], ["t", "ṭ"], ["d", "ḍ"], ["n", "ṇ"],
  ["th", "ṭh"], ["dh", "ḍh"], ["ṃ", "m"], ["ṃ", "n"], ["k", "kh"], ["g", "gh"], ["c", "ch"],
  ["j", "jh"], ["t", "th"], ["d", "dh"], ["p", "ph"], ["b", "bh"], ["e", "ai"], ["o", "au"],
];

function subCost(a: string, b: string) {
  if (a === b) return 0;
  if (SIBILANT.has(a) && SIBILANT.has(b)) return 0.6;
  for (const [x, y] of PAIRS) if ((a === x && b === y) || (a === y && b === x)) return 0.5;
  return 1;
}

export type TextDiff = {
  letterScore: number;
  wordScore: number;
  issues: { expected: string; heard: string; kind: "vowel_length" | "sibilant" | "aspiration" | "retroflex" | "other" }[];
};

function classify(e: string, h: string): TextDiff["issues"][number]["kind"] {
  if (SIBILANT.has(e) && SIBILANT.has(h)) return "sibilant";
  if (["a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ"].includes(e) && e[0]?.normalize("NFD")[0] === h[0]?.normalize("NFD")[0]) return "vowel_length";
  if (e.endsWith("h") !== h.endsWith("h") && e[0] === h[0]) return "aspiration";
  if (e.normalize("NFD")[0] === h.normalize("NFD")[0]) return "retroflex";
  return "other";
}

const clean = (s: string) =>
  (/[\u0900-\u097F]/.test(s) ? devanagariToIast(s) : s).toLowerCase().replace(/m̐/g, "ṃ").replace(/ṁ/g, "ṃ");

const deaccent = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ch/g, "c").replace(/sh/g, "s");

export function compareText(expectedIast: string, heardRaw: string, _plainPass = false): TextDiff {
  // A transcript without diacritics can't tell ā from a or ṣ from s — compare
  // on plain letters and don't report those as mistakes.
  const plain = !/[\u0900-\u097F]/.test(heardRaw) && !/[^\x00-\x7F]/.test(heardRaw);
  if (plain && !_plainPass) {
    const r = compareText(deaccent(clean(expectedIast)), deaccent(heardRaw.toLowerCase()).replace(/[^a-z |]/g, " "), true);
    return { ...r, issues: r.issues.filter((x) => x.kind === "other") };
  }
  const heard = heardRaw;
  const E = phones(clean(expectedIast)).filter((p) => p !== "|" && p !== " ");
  const H = phones(clean(heard)).filter((p) => p !== "|" && p !== " ");
  const n = E.length;
  const m = H.length;
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => [i, ...Array(m).fill(0)]);
  for (let j = 1; j <= m; j++) d[0]![j] = j;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + subCost(E[i - 1]!, H[j - 1]!));

  // Backtrace for substitution issues.
  const issues: TextDiff["issues"] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const c = subCost(E[i - 1]!, H[j - 1]!);
    if (d[i]![j] === d[i - 1]![j - 1]! + c) {
      if (c > 0 && c < 1) issues.push({ expected: E[i - 1]!, heard: H[j - 1]!, kind: classify(E[i - 1]!, H[j - 1]!) });
      i--;
      j--;
    } else if (d[i]![j] === d[i - 1]![j]! + 1) i--;
    else j--;
  }

  const ew = clean(expectedIast).replace(/[|।॥.,;:!?'"-]/g, " ").split(/\s+/).filter(Boolean);
  const hw = clean(heard).replace(/[|।॥.,;:!?'"-]/g, " ").split(/\s+/).filter(Boolean);
  // Word-level: count expected words that appear (loosely) in the transcript.
  const strip = (w: string) => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const hs = hw.map(strip).join(" ");
  const found = ew.filter((w) => hs.includes(strip(w).slice(0, Math.max(3, Math.ceil(strip(w).length * 0.6))))).length;

  return {
    letterScore: n ? Math.max(0, Math.round(100 * (1 - d[n]![m]! / Math.max(n, 1)))) : 0,
    wordScore: ew.length ? Math.round((100 * found) / ew.length) : 0,
    issues: issues.reverse(),
  };
}
