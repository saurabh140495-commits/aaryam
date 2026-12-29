import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Flame, RotateCcw, Sparkles } from "lucide-react";
import { ChantFeedback } from "@/components/ChantFeedback";
import { useState } from "react";
import { toast } from "sonner";
import { ChantAudio } from "@/components/ChantAudio";
import { useChantAudio } from "@/lib/chant-audio";
import { publicContentQueryOptions, useContent } from "@/lib/cms";
import { getPracticeStats, recordChantCount } from "@/lib/chant.functions";

export const Route = createFileRoute("/practice")({
  head: () => ({
    meta: [
      { title: "Chant Practice Studio · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Practise Gayatri, Mrityunjaya and other mantras with a personalized japa counter and pronunciation feedback.",
      },
      { property: "og:title", content: "Chant Practice Studio · Aaryam Foundation" },
      {
        property: "og:description",
        content: "User-based Japa counter, Sanskrit with transliteration, and chant pronunciation feedback.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicContentQueryOptions),
  component: PracticePage,
});

function PracticePage() {
  const qc = useQueryClient();
  const { getSource } = useChantAudio();
  const { chants } = useContent();
  const [chantId, setChantId] = useState<string | null>(null);
  const [count, setCount] = useState(0);

  const { data: stats } = useQuery({
    queryKey: ["practice-stats"],
    queryFn: getPracticeStats,
    staleTime: 15_000,
  });

  const chant = chants.find((c) => c.id === chantId) ?? chants[0];
  if (!chant) return <p className="text-sm text-muted-foreground">Loading chants…</p>;

  const progress = Math.min(100, Math.round((count / chant.recommended_count) * 100));
  const chantStats = stats?.chantCounters?.[chant.id];
  const totalChantCount = chantStats?.total ?? 0;
  const todayChantCount = chantStats?.today ?? 0;
  const currentStreak = stats?.currentStreak ?? 0;
  const cycleProgress = stats?.cycleProgress ?? 0;

  const handleIncrement = async (delta = 1) => {
    const nextCount = count + delta;
    const isCompleted = nextCount >= chant.recommended_count;
    setCount(nextCount);

    if (isCompleted && count < chant.recommended_count) {
      toast.success(`Completed sacred round of ${chant.recommended_count} repetitions! 🌸`);
    }

    try {
      await recordChantCount({
        chant_id: chant.id,
        count_delta: delta,
        round_completed: isCompleted,
      });
      void qc.invalidateQueries({ queryKey: ["practice-stats"] });
    } catch (e) {
      console.error("Failed to record chant count:", e);
    }
  };

  const handleReset = () => {
    setCount(0);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Practice Studio</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Chant along, keep your personal count, and review your uccharan.
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {chants.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setChantId(c.id);
              setCount(0);
            }}
            className={
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
              (c.id === chant.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground")
            }
          >
            {c.title}
          </button>
        ))}
      </div>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-display text-lg font-semibold">{chant.title}</h2>
        <p className="sanskrit mt-3 text-xl leading-relaxed">{chant.text_sanskrit}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground italic">
          {chant.text_transliterated}
        </p>
      </section>

      <ChantAudio title={chant.title} source={getSource(chant.id)} />

      <section className="surface-dawn rounded-3xl border border-border p-5 text-center shadow-soft">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-foreground">
            <Flame className="size-3.5 text-primary" />
            {currentStreak > 0 ? `${currentStreak}-day streak` : "Start streak today"}
          </span>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
            Day {cycleProgress} of 21
          </span>
        </div>

        <p className="mt-4 text-xs tracking-widest text-muted-foreground uppercase">Japa count</p>
        <p className="mt-1 font-display text-5xl font-semibold text-foreground">
          {count}
          <span className="text-xl text-muted-foreground"> / {chant.recommended_count}</span>
        </p>

        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="surface-ember h-full transition-all" style={{ width: `${progress}%` }} />
        </div>

        {/* User Stats breakdown */}
        <div className="mt-3 flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <span>Today: <strong className="text-foreground">{todayChantCount}</strong></span>
          <span>·</span>
          <span>Total: <strong className="text-foreground">{totalChantCount}</strong></span>
          {stats?.todayCompleted && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-medium text-primary">
                <Sparkles className="size-3" /> Sadhana active
              </span>
            </>
          )}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => handleIncrement(1)}
            className="surface-ember flex-1 rounded-2xl py-4 text-base font-semibold shadow-sm transition hover:opacity-95 active:scale-[0.99]"
          >
            Count one round (+1)
          </button>
          <button
            type="button"
            onClick={() => handleIncrement(10)}
            className="rounded-2xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:bg-accent"
            title="Add 10 counts"
          >
            +10
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset current round count"
            title="Reset current round count"
            className="grid w-14 place-items-center rounded-2xl border border-border bg-card transition hover:bg-accent"
          >
            <RotateCcw className="size-5 text-muted-foreground" />
          </button>
        </div>
      </section>

      <ChantFeedback chant={chant} onRound={() => handleIncrement(1)} />
    </div>
  );
}
