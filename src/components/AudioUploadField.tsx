import { useState, useRef } from "react";
import { Check, Copy, ExternalLink, FileAudio, Link2, Loader2, Play, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadAudioFile } from "@/lib/admin.functions";

export function AudioUploadField({
  value,
  onChange,
  label,
  placeholder = "https://cdn.example.com/audio.mp3",
  category = "audio",
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  placeholder?: string;
  category?: string;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 24 MB
    if (file.size > 24 * 1024 * 1024) {
      toast.error("Audio file is too large (maximum 24 MB).");
      return;
    }

    setIsUploading(true);
    try {
      const data = await uploadAudioFile(file, category);
      onChange(data.url);
      toast.success(`Audio "${file.name}" uploaded successfully!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload audio file.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    toast.success("Audio URL copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-2 rounded-2xl border border-border/80 bg-background/50 p-3.5">
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">{label}</span>
          <button
            type="button"
            onClick={() => setShowManualUrl(!showManualUrl)}
            className="text-[0.7rem] font-medium text-primary hover:underline"
          >
            {showManualUrl ? "Upload File" : "Paste Link Instead"}
          </button>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload button or Manual URL input */}
      {showManualUrl ? (
        <div className="space-y-1.5">
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={value || ""}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
            />
          </div>
          <p className="text-[0.7rem] text-muted-foreground">
            Direct audio URL (.mp3, .wav) or hosted link.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20 disabled:opacity-60"
          >
            {isUploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {isUploading ? "Uploading to Cloudflare…" : "Upload Audio File"}
          </button>

          <span className="text-[0.7rem] text-muted-foreground">
            MP3, WAV, M4A, OGG up to 24 MB
          </span>
        </div>
      )}

      {/* Audio preview player & actions if value is set */}
      {value ? (
        <div className="mt-2 space-y-2 rounded-xl border border-border bg-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <FileAudio className="size-4 shrink-0 text-primary" />
              <span className="truncate text-xs font-medium text-foreground" title={value}>
                {value.split("/").pop() || value}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleCopy}
                title="Copy audio link"
                className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                title="Remove audio"
                className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Standard HTML5 audio preview (only if not youtube) */}
          {!value.includes("youtube.com") && !value.includes("youtu.be") && (
            <audio
              controls
              preload="none"
              src={value}
              className="mt-1 h-8 w-full rounded-lg"
            >
              Your browser does not support audio playback.
            </audio>
          )}
        </div>
      ) : (
        <p className="text-[0.7rem] text-muted-foreground italic">
          No audio file attached yet.
        </p>
      )}
    </div>
  );
}

