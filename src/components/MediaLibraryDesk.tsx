import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, FileAudio, Loader2, Music, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { deleteMediaFile, getMediaFiles, uploadAudioFile } from "@/lib/admin.functions";

export function MediaLibraryDesk() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: files = [], isLoading, error } = useQuery({
    queryKey: ["admin-media-files"],
    queryFn: getMediaFiles,
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 24 * 1024 * 1024) {
      toast.error("Audio file is too large (maximum 24 MB).");
      return;
    }

    setIsUploading(true);
    try {
      await uploadAudioFile(file, "library");
      toast.success(`Audio "${file.name}" uploaded to Cloudflare!`);
      void qc.invalidateQueries({ queryKey: ["admin-media-files"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteMediaFile(id);
      toast.success("Audio file removed.");
      void qc.invalidateQueries({ queryKey: ["admin-media-files"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete file.");
    }
  };

  const handleCopy = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Audio URL copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Music className="size-5 text-primary" /> Audio Media Library
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Central repository of audio files stored directly on Cloudflare KV.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="surface-ember inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            {isUploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {isUploading ? "Uploading…" : "Upload Audio to Cloudflare"}
          </button>
        </div>
      </div>

      {isLoading && (
        <p className="mt-4 text-xs text-muted-foreground">Loading audio library…</p>
      )}

      {error && (
        <p className="mt-4 text-xs text-destructive">Could not load audio library.</p>
      )}

      {!isLoading && files.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center">
          <FileAudio className="mx-auto size-8 text-muted-foreground/60" />
          <p className="mt-2 text-xs font-medium text-foreground">No audio files uploaded yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload MP3, WAV or M4A audio files here or directly within any Chant or Ritual edit form.
          </p>
        </div>
      )}

      {files.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-background/50 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <FileAudio className="size-4 shrink-0 text-primary" />
                  <span className="truncate text-sm font-semibold text-foreground">
                    {f.filename}
                  </span>
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-accent-foreground">
                    {formatBytes(f.size_bytes)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <audio
                    controls
                    preload="none"
                    src={f.url}
                    className="h-7 w-full max-w-sm rounded"
                  />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => handleCopy(f.url, f.id)}
                  title="Copy direct audio URL"
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent"
                >
                  {copiedId === f.id ? <Check className="size-3 text-primary" /> : <Copy className="size-3" />}
                  {copiedId === f.id ? "Copied" : "Copy URL"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(f.id, f.filename)}
                  title="Delete audio file"
                  className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
