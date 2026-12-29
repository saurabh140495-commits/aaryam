import { createFileRoute } from "@tanstack/react-router";
import { Clock, Play } from "lucide-react";
import { publicContentQueryOptions, useContent } from "@/lib/cms";

export const Route = createFileRoute("/rituals")({
  head: () => ({
    meta: [
      { title: "Guided Rituals & Samagri · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Step-by-step guided pujas with samagri checklists, timings, audio guidance and dos and don'ts.",
      },
      { property: "og:title", content: "Guided Rituals & Samagri · Aaryam Foundation" },
      {
        property: "og:description",
        content: "Daily, weekly and monthly pujas with full procedure and samagri lists.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicContentQueryOptions),
  component: RitualsPage,
});

function RitualsPage() {
  const { rituals } = useContent();

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Guided Rituals & Samagri</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Step-by-step pujas with full procedure, samagri and audio.
        </p>
      </header>

      {rituals.map((ritual) => (
        <article
          key={ritual.id}
          className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
        >
          <div className="px-5 py-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-accent-foreground">
                {ritual.category}
              </span>
              <Clock className="size-3.5" />
              {ritual.duration_minutes} min
            </div>
            <h2 className="mt-2 font-display text-lg font-semibold">{ritual.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{ritual.overview}</p>
          </div>

          <div className="space-y-5 border-t border-border px-5 py-5">
            <button
              type="button"
              className="surface-ember flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <Play className="size-4" /> Play guided audio
            </button>

            <section>
              <h3 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Procedure
              </h3>
              <ol className="mt-3 space-y-3">
                {ritual.procedure_steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h3 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Samagri
              </h3>
              <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
                {ritual.samagri_list.map((s) => (
                  <li key={s.item} className="flex justify-between gap-3 px-4 py-2.5 text-sm">
                    <span>{s.item}</span>
                    <span className="font-semibold text-muted-foreground">{s.qty}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-gold/40 bg-gold/10 p-4">
              <h3 className="text-xs font-semibold tracking-widest text-gold uppercase">
                Dos & don'ts
              </h3>
              <p className="mt-2 text-sm leading-relaxed">{ritual.dos_and_donts}</p>
            </section>
          </div>
        </article>
      ))}
    </div>
  );
}
