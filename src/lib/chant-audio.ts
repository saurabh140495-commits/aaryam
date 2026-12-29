import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { adminUpsert } from "@/lib/admin.functions";
import { usePublicContent } from "@/lib/cms";

export type ChantAudioKind = "file" | "youtube";

export type ChantAudioSource = {
  kind: ChantAudioKind;
  /** Direct audio file URL, or a YouTube watch/short/embed link. */
  url: string;
  /** Who recited it — shown under the player. */
  reciter?: string;
};

/** Extract the YouTube video id from watch, youtu.be, shorts or embed URLs. */
export function youtubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/,
  );
  return m?.[1] ?? null;
}

/** Reference recitations, stored on each chant record and edited in the CMS. */
export function useChantAudio() {
  const content = usePublicContent();
  const queryClient = useQueryClient();
  const rows = (content.data?.chants ?? []) as Record<string, any>[];

  const rowFor = useCallback((slug: string) => rows.find((c) => c["slug"] === slug), [rows]);

  const getSource = useCallback(
    (chantId: string): ChantAudioSource | null => {
      const row = rowFor(chantId);
      if (!row?.["audio_url"]) return null;
      return {
        kind: (row["audio_kind"] as ChantAudioKind) ?? "file",
        url: row["audio_url"] as string,
        ...(row["reciter"] ? { reciter: row["reciter"] as string } : {}),
      };
    },
    [rowFor],
  );

  const setSource = useCallback(
    async (chantId: string, source: ChantAudioSource) => {
      const row = rowFor(chantId);
      if (!row) return;
      await adminUpsert({
        data: {
          table: "chants",
          values: {
            ...row,
            audio_kind: source.kind,
            audio_url: source.url,
            reciter: source.reciter ?? null,
          },
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["public-content"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    },
    [rowFor, queryClient],
  );

  const clearSource = useCallback(
    async (chantId: string) => {
      const row = rowFor(chantId);
      if (!row) return;
      await adminUpsert({
        data: {
          table: "chants",
          values: { ...row, audio_url: null, reciter: null },
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["public-content"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    },
    [rowFor, queryClient],
  );

  return {
    getSource,
    setSource,
    clearSource,
    isOverridden: (id: string) => !!rowFor(id)?.["audio_url"],
  };
}
