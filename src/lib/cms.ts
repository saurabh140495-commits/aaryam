/**
 * Client-side adapters: database rows → the shapes the UI already speaks.
 *
 * Everything the public app shows comes from one cached query so pages stay
 * snappy on mobile; the shipped sample content is used only as a fallback while
 * the first request is in flight.
 */
import { queryOptions, useQuery } from "@tanstack/react-query";
import { getPublicContent } from "@/lib/content.functions";
import type { Chant, LiveEvent, PanchangDay, Ritual, SamagriItem } from "@/lib/vedic-data";
import type { Festival } from "@/lib/calendar-data";
import type { DonationClass, DonationClassId, DonationDrive } from "@/lib/donation-data";
import type { ChantAudioKind, ChantAudioSource } from "@/lib/chant-audio";

export const publicContentQueryOptions = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
  staleTime: 60_000,
});

export function usePublicContent() {
  return useQuery(publicContentQueryOptions);
}

type Row = Record<string, any>;

export function toPanchang(r: Row): PanchangDay {
  return {
    id: r["id"],
    date: r["date"],
    tithi: r["tithi"],
    nakshatra: r["nakshatra"],
    navamsha: r["navamsha"] ?? "",
    sunrise: r["sunrise"] ?? "",
    sunset: r["sunset"] ?? "",
    auspicious_muhurta_start: r["auspicious_muhurta_start"] ?? "",
    auspicious_muhurta_end: r["auspicious_muhurta_end"] ?? "",
    rahu_kalam: r["rahu_kalam"] ?? "",
    gurudev_daily_message: r["gurudev_daily_message"] ?? "",
  };
}

export function toRitual(r: Row): Ritual {
  return {
    id: r["slug"] ?? r["id"],
    title: r["title"],
    category: r["category"],
    duration_minutes: r["duration_minutes"],
    overview: r["overview"] ?? "",
    procedure_steps: (r["procedure_steps"] ?? []) as string[],
    samagri_list: (r["samagri_list"] ?? []) as SamagriItem[],
    audio_url: r["audio_url"] ?? "",
    dos_and_donts: r["dos_and_donts"] ?? "",
  };
}

export function toChant(r: Row): Chant {
  return {
    id: r["slug"] ?? r["id"],
    title: r["title"],
    text_sanskrit: r["text_sanskrit"] ?? "",
    text_transliterated: r["text_transliterated"] ?? "",
    audio_url: r["audio_url"] ?? "",
    recommended_count: r["recommended_count"] ?? 108,
    svara_marks: r["svara_marks"] ?? null,
    reference_audio_url: r["reference_audio_url"] ?? null,
  };
}

export function toChantAudio(r: Row): ChantAudioSource | null {
  if (!r["audio_url"]) return null;
  return {
    kind: (r["audio_kind"] as ChantAudioKind) ?? "file",
    url: r["audio_url"],
    ...(r["reciter"] ? { reciter: r["reciter"] as string } : {}),
  };
}

export function toLiveEvent(r: Row): LiveEvent {
  return {
    id: r["slug"] ?? r["id"],
    title: r["title"],
    speaker: r["speaker"] ?? "",
    date: r["date"],
    time: r["time"] ?? "",
    duration_minutes: r["duration_minutes"] ?? 60,
    channel: r["channel"] ?? "",
    timezone: r["timezone"] ?? "Asia/Kolkata",
    description: r["description"] ?? "",
  };
}

export function toFestival(r: Row): Festival {
  const festival: Festival = {
    name: r["name"],
    kind: r["kind"],
    note: r["note"] ?? "",
  };
  if (r["activity_title"]) {
    festival.activity = {
      eventId: r["activity_event_id"] ?? `parva-${r["month_day"]}`,
      title: r["activity_title"],
      time: r["activity_time"] ?? "",
      timezone: r["activity_timezone"] ?? "Asia/Kolkata",
      duration_minutes: r["activity_duration_minutes"] ?? 60,
      venue: r["activity_venue"] ?? "",
      seva: r["activity_seva"] ?? "",
      registration: !!r["activity_registration"],
    };
  }
  return festival;
}

export function toDonationClass(r: Row): DonationClass {
  return {
    id: r["slug"] as DonationClassId,
    name: r["name"],
    sanskrit: r["sanskrit"] ?? "",
    purpose: r["purpose"] ?? "",
    detail: r["detail"] ?? "",
    amounts: (r["amounts"] ?? []) as number[],
    unit: r["unit"] ?? "",
    impact: r["impact"] ?? "",
    accent: (r["accent"] ?? "gold") as DonationClass["accent"],
  };
}

export function toDonationDrive(r: Row): DonationDrive {
  return {
    id: r["slug"] ?? r["id"],
    classId: r["class_slug"] as DonationClassId,
    title: r["title"],
    date: r["date"],
    time: r["time"] ?? "",
    timezone: r["timezone"] ?? "Asia/Kolkata",
    venue: r["venue"] ?? "",
    need: r["need"] ?? "",
    target: Number(r["target"] ?? 0),
    raised: Number(r["raised"] ?? 0),
    volunteers: !!r["volunteers"],
  };
}

/** Convenience bundle used across the app's pages. */
export function useContent() {
  const query = usePublicContent();
  const d = query.data;
  return {
    ...query,
    panchang: (d?.panchang ?? []).map(toPanchang),
    rituals: (d?.rituals ?? []).map(toRitual),
    chants: (d?.chants ?? []).map(toChant),
    chantAudio: Object.fromEntries(
      (d?.chants ?? [])
        .map((r: Row) => [r["slug"], toChantAudio(r)] as const)
        .filter(([, v]) => !!v),
    ) as Record<string, ChantAudioSource>,
    liveEvents: (d?.liveEvents ?? []).map(toLiveEvent),
    festivals: Object.fromEntries(
      (d?.festivals ?? []).map((r: Row) => [r["month_day"] as string, toFestival(r)] as const),
    ) as Record<string, Festival>,
    donationClasses: (d?.donationClasses ?? []).map(toDonationClass),
    donationDrives: (d?.donationDrives ?? []).map(toDonationDrive),
    payment: d?.payment ?? null,
  };
}
