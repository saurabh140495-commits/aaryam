import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Mic, RotateCcw, Sparkles, Square } from "lucide-react";
import { toast } from "sonner";
import { useChantRecorder } from "@/hooks/use-chant-recorder";
import { analyse, decodeToMono, type AudioFeatures } from "@/lib/chant-analysis";
import { parseSvaraMarks, scoreChant, templateTips, type ChantScore } from "@/lib/chant-scoring";
import { coachAndSaveSession, getMyPracticeSessions, transcribeChant } from "@/lib/chant.functions";
import { usePreferences } from "@/lib/preferences";
import type { Chant } from "@/lib/vedic-data";
import { cn } from "@/lib/utils";

const refCache = new Map<string, Promise<AudioFeatures | null>>();
function referenceFeatures(url: string) {
  if (!refCache.has(url))
    refCache.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.blob() : null))
        .then(async (b) => (b ? (({ data, sr }) => analyse(data, sr))(await decodeToMono(b)) : null))
        .catch(() => null),
    );
  return refCache.get(url)!;
}

async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const SVARA_LABEL = { marks: "Svara accuracy", reference: "Svara (vs reference)", steadiness: "Svara steadiness" } as const;

export function ChantFeedback({ chant, onRound }: { chant: Chant; onRound?: () => void }) {
  const { mode, signedIn } = usePreferences();
  const elder = mode === "elder";
  const recorder = useChantRecorder();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: ChantScore; tips: string[]; chantId: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const history = useQuery({
    queryKey: ["practice-sessions", chant.id],
    queryFn: () => getMyPracticeSessions({ data: { chant_slug: chant.id } }),
    enabled: signedIn,
  });

  const current = result?.chantId === chant.id ? result : null;
  const recording = recorder.state === "recording";

  async function toggle() {
    if (!recording) {
      setResult(null);
      setPicked(null);
      const ok = await recorder.start();
      if (!ok)
        toast.error(
          recorder.state === "unsupported"
            ? "This browser can't record audio."
            : "Microphone permission is needed to hear your chant.",
        );
      return;
    }
    const blob = await recorder.stop();
    if (!blob) return;
    try {
      setBusy("Listening to your chant…");
      const { data, sr } = await decodeToMono(blob);
      const features = analyse(data, sr);
      const refUrl = chant.reference_audio_url && !/youtu/.test(chant.reference_audio_url) ? chant.reference_audio_url : null;
      const [ref, tx] = await Promise.all([
        refUrl ? referenceFeatures(refUrl) : Promise.resolve(null),
        signedIn && features.voicedS >= 1.5
          ? toBase64(blob).then((b64) =>
              transcribeChant({ data: { audioBase64: b64, mime: blob.type, hint: chant.text_transliterated } }).catch(() => ({ transcript: null, error: "failed" })),
            )
          : Promise.resolve({ transcript: null, error: null }),
      ]);
      const score = scoreChant({
        iast: chant.text_transliterated,
        features,
        transcript: tx.transcript,
        svaraMarks: parseSvaraMarks(chant.svara_marks),
        reference: ref,
      });
      let tips = templateTips(score);
      if (signedIn && score.overall > 0) {
        setBusy("Preparing your guidance…");
        const out = await coachAndSaveSession({
          data: {
            chant_slug: chant.id,
            chant_title: chant.title,
            overall: score.overall,
            pronunciation: score.pronunciation,
            rhythm: score.rhythm,
            svara: score.svara,
            svara_method: score.svaraMethod,
            duration_s: Math.round(score.durationS * 10) / 10,
            errors: score.errors.map(({ category, issue, severity, message }) => ({ category, issue, severity, message })),
            fallbackTips: tips,
            elder,
          },
        }).catch(() => null);
        if (out) tips = out.tips;
        void qc.invalidateQueries({ queryKey: ["practice-sessions", chant.id] });
        void qc.invalidateQueries({ queryKey: ["practice-stats"] });
      }
      setResult({ score, tips, chantId: chant.id });
      if (score.overall > 0 && onRound) onRound();
    } catch (e) {
      console.error(e);
      toast.error("We couldn't read that recording. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const last = history.data?.[0];
  const bars = current
    ? [
        { label: "Pronunciation", score: current.score.pronunciation, note: current.score.transcriptUsed ? "" : " (vowel length only)" },
        { label: "Rhythm (laya)", score: current.score.rhythm, note: "" },
        { label: SVARA_LABEL[current.score.svaraMethod], score: current.score.svara, note: "" },
      ]
    : last
      ? [
          { label: "Pronunciation", score: last.pronunciation, note: "" },
          { label: "Rhythm (laya)", score: last.rhythm, note: "" },
          { label: SVARA_LABEL[(last.svara_method as keyof typeof SVARA_LABEL) ?? "steadiness"] ?? "Svara", score: last.svara, note: "" },
        ]
      : null;
  const tips = current?.tips ?? ((last?.tips as string[] | undefined) ?? []);
  const overall = current?.score.overall ?? last?.overall;
  const errBySyl = new Map((current?.score.errors ?? []).filter((e) => e.syllable !== undefined).map((e) => [e.syllable!, e]));
  const mm = Math.floor(recorder.elapsed / 60);
  const ss = String(Math.floor(recorder.elapsed % 60)).padStart(2, "0");

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <button
        type="button"
        onClick={toggle}
        disabled={!!busy}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-2xl font-semibold transition-colors disabled:opacity-60",
          elder ? "py-5 text-lg" : "py-4 text-base",
          recording ? "bg-destructive text-destructive-foreground" : "border border-primary/50 text-primary",
        )}
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : recording ? <Square className="size-5" /> : <Mic className="size-5" />}
        {busy ?? (recording ? `Stop and review · ${mm}:${ss}` : current ? "Chant again for feedback" : "Chant for feedback")}
      </button>

      {recording && (
        <div className="mt-5 flex h-16 items-end justify-center gap-1" aria-hidden>
          {recorder.levels.map((v, i) => (
            <span key={i} className="w-1.5 rounded-full bg-primary/70 transition-[height] duration-75" style={{ height: `${8 + v * 56}px` }} />
          ))}
        </div>
      )}

      {!recording && !busy && !signedIn && (
        <p className="mt-3 rounded-2xl bg-secondary/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          Your rhythm and svara are scored here for everyone. <span className="font-medium text-foreground">Sign in</span> to receive detailed guidance on your pronunciation and personal coaching from your practice, with your progress kept safely for you.
        </p>
      )}

      {!recording && !busy && bars && (
        <div className="mt-5 space-y-3">
          <div className="flex items-baseline justify-between">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              <Sparkles className="size-3.5 text-gold" /> {current ? "This attempt" : "Last session"}
            </p>
            {overall !== undefined && <p className="font-display text-2xl font-semibold">{overall}%</p>}
          </div>

          {!elder &&
            bars.map((f) => (
              <div key={f.label}>
                <div className="flex justify-between text-sm">
                  <span>
                    {f.label}
                    <span className="text-xs text-muted-foreground">{f.note}</span>
                  </span>
                  <span className="font-semibold">{f.score}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-gold" style={{ width: `${f.score}%` }} />
                </div>
              </div>
            ))}

          {tips.slice(0, elder ? 1 : 2).map((t) => (
            <p key={t} className={cn("text-muted-foreground", elder ? "text-base" : "text-sm")}>{t}</p>
          ))}

          {current && !elder && current.score.syllables.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">Tap a highlighted syllable to see what to fix.</p>
              <p className="flex flex-wrap gap-x-0.5 gap-y-1 text-sm leading-relaxed italic">
                {current.score.syllables.map((s, i) => {
                  const e = errBySyl.get(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!e}
                      onClick={() => setPicked(i)}
                      className={cn(
                        "rounded px-0.5",
                        e ? "bg-primary/15 text-primary underline decoration-dotted" : "text-muted-foreground",
                        picked === i && "ring-1 ring-primary",
                        (s.pauseAfter || current.score.syllables[i + 1]?.word !== s.word) && "mr-1.5",
                      )}
                    >
                      {s.text}
                      {s.pauseAfter ? " |" : ""}
                    </button>
                  );
                })}
              </p>
              {picked !== null && errBySyl.get(picked) && (
                <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-sm">{errBySyl.get(picked)!.message}</p>
              )}
            </div>
          )}

          {!elder && history.data && history.data.length > 1 && (
            <div className="flex items-end gap-1 pt-1" aria-label="Last attempts">
              {[...history.data].reverse().map((h) => (
                <span key={h.id} title={`${h.overall}%`} className="w-3 rounded-sm bg-primary/60" style={{ height: `${6 + h.overall * 0.3}px` }} />
              ))}
              <span className="ml-2 text-xs text-muted-foreground">last {history.data.length} attempts</span>
            </div>
          )}

          {current && (
            <button type="button" onClick={() => setResult(null)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <RotateCcw className="size-3" /> Clear
            </button>
          )}
          {!elder && (
            <p className="text-[11px] text-muted-foreground">
              Scores are measured from your recording; pronunciation is an approximation. Your audio is not stored.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
