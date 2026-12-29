import { Headphones, Youtube } from "lucide-react";
import { youtubeId, type ChantAudioSource } from "@/lib/chant-audio";

/**
 * Reference recitation player for a chant — plays a hosted audio file or an
 * embedded YouTube recitation, whichever the CMS has attached.
 */
export function ChantAudio({ title, source }: { title: string; source: ChantAudioSource | null }) {
  const videoId = source && source.kind === "youtube" ? youtubeId(source.url) : null;

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Headphones className="size-5 text-primary" /> Listen first
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Hear the original recitation of {title} before you begin your rounds.
      </p>

      {!source || !source.url ? (
        <p className="mt-4 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          No reference recitation attached yet. The content team can upload a file or paste a hosted
          link from the Admin CMS.
        </p>
      ) : videoId ? (
        <div className="mt-4 space-y-2">
          <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-muted">
            <iframe
              className="size-full"
              src={`https://www.youtube.com/embed/${videoId}?rel=0`}
              title={`${title} — reference recitation`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Youtube className="size-3.5" /> {source.reciter ?? "Hosted recitation"}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <audio controls preload="none" src={source.url} className="w-full">
            <track kind="captions" />
          </audio>
          <p className="text-xs text-muted-foreground">
            {source.reciter ?? "Aaryam Foundation recording"}
          </p>
        </div>
      )}
    </section>
  );
}
