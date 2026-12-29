import { eventTimes } from "@/lib/astro";
import { useUserLocation } from "@/lib/location";
import { formatLongDate } from "@/lib/vedic-data";

/** A Foundation event's clock time: yours first, the venue's underneath when it differs. */
export function useEventTime(date: string, time: string, venueTz = "Asia/Kolkata") {
  const { location } = useUserLocation();
  const t = eventTimes(date, time, venueTz, location.timezone);
  if (!t) return { primary: time, secondary: null as string | null, localDate: date };
  return {
    primary: t.local,
    secondary: t.sameZone ? null : `${t.venue} at venue`,
    localDate: t.localDate,
  };
}

export function EventTime({
  date,
  time,
  tz,
  withDate = false,
}: {
  date: string;
  time: string;
  tz?: string | undefined;
  withDate?: boolean;
}) {
  const t = useEventTime(date, time, tz);
  const shifted = t.localDate !== date;
  return (
    <span>
      {(withDate || shifted) && <>{formatLongDate(t.localDate)} · </>}
      <span className="font-semibold">{t.primary}</span>
      {t.secondary && <span className="text-muted-foreground"> · {t.secondary}</span>}
    </span>
  );
}
