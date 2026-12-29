import { Link2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useChantAudio, type ChantAudioKind } from "@/lib/chant-audio";
import { useContent } from "@/lib/cms";
import { AudioUploadField } from "@/components/AudioUploadField";

/** Attach a reference recitation to each chant: upload a file or paste a hosted link. */
export function ChantAudioDesk() {
  const { getSource, setSource, clearSource, isOverridden } = useChantAudio();
  const { chants } = useContent();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Upload className="size-5 text-primary" /> Chant reference audio
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Link a hosted recitation (YouTube) or an audio file URL. It appears as “Listen first” on the
        Practice page.
      </p>

      <ul className="mt-4 space-y-3">
        {chants.map((c) => {
          const src = getSource(c.id);
          const open = openId === c.id;
          return (
            <li key={c.id} className="rounded-2xl border border-border p-4">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : c.id)}
                className="flex w-full items-baseline justify-between gap-3 text-left"
              >
                <span className="font-medium">{c.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {isOverridden(c.id) ? "Attached" : "None"}
                </span>
              </button>
              <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                <Link2 className="size-3.5 shrink-0" /> {src?.url || "No source attached"}
              </p>

              {open && (
                <AudioSourceForm
                  initialKind={src?.kind ?? "youtube"}
                  initialUrl={src?.url ?? ""}
                  initialReciter={src?.reciter ?? ""}
                  onSave={async (kind, url, reciter) => {
                    await setSource(c.id, reciter ? { kind, url, reciter } : { kind, url });
                    toast.success(`Reference audio saved for ${c.title}`);
                    setOpenId(null);
                  }}
                  onReset={async () => {
                    await clearSource(c.id);
                    toast.success(`Reference audio removed for ${c.title}`);
                    setOpenId(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AudioSourceForm({
  initialKind,
  initialUrl,
  initialReciter,
  onSave,
  onReset,
}: {
  initialKind: ChantAudioKind;
  initialUrl: string;
  initialReciter: string;
  onSave: (kind: ChantAudioKind, url: string, reciter: string) => void | Promise<void>;
  onReset: () => void | Promise<void>;
}) {
  const [kind, setKind] = useState<ChantAudioKind>(initialKind);
  const [url, setUrl] = useState(initialUrl);
  const [reciter, setReciter] = useState(initialReciter);

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="flex gap-2">
        {(["youtube", "file"] as ChantAudioKind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors " +
              (kind === k
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground")
            }
          >
            {k === "youtube" ? "Hosted link" : "Audio file"}
          </button>
        ))}
      </div>

      {kind === "file" ? (
        <AudioUploadField
          label="Chant Audio File"
          value={url}
          onChange={(newUrl) => setUrl(newUrl)}
          category="chants"
        />
      ) : (
        <label className="block text-sm">
          <span className="text-muted-foreground">YouTube or hosted audio URL</span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
      )}

      <label className="block text-sm">
        <span className="text-muted-foreground">Reciter / credit</span>
        <input
          value={reciter}
          onChange={(e) => setReciter(e.target.value)}
          placeholder="Ved Pandit Sri Krishnamurthy"
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
        />
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={!url.trim()}
          onClick={() => void onSave(kind, url.trim(), reciter.trim())}
          className="surface-ember flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          Save audio
        </button>
        <button
          type="button"
          onClick={() => void onReset()}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
