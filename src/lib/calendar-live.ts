/**
 * Calendar sources backed by the database, with the astronomical derivation as
 * the fallback for any day the content desk hasn't published a Panchang for.
 */
import { useCallback, useMemo } from "react";
import { derivePanchang, type Festival } from "@/lib/calendar-data";
import type { PanchangDay } from "@/lib/vedic-data";
import type { DonationDrive } from "@/lib/donation-data";
import { useContent } from "@/lib/cms";
import { localPanchang } from "@/lib/astro";
import { useUserLocation } from "@/lib/location";

export function useCalendarSources() {
  const content = useContent();
  const { location } = useUserLocation();

  const panchangByDate = useMemo(
    () => new Map(content.panchang.map((d) => [d["date"], d])),
    [content.panchang],
  );

  const panchangFor = useCallback(
    (iso: string): PanchangDay => {
      const base = panchangByDate.get(iso) ?? derivePanchang(iso);
      const lp = localPanchang(iso, location);
      if (!lp) return base;
      return {
        ...base,
        tithi: lp.tithi,
        nakshatra: lp.nakshatra,
        navamsha: lp.navamsha,
        sunrise: lp.sunrise,
        sunset: lp.sunset,
        auspicious_muhurta_start: lp.brahmaStart,
        auspicious_muhurta_end: lp.brahmaEnd,
        rahu_kalam: lp.rahu,
        abhijit: lp.abhijit,
        yamaganda: lp.yamaganda,
        gulika: lp.gulika,
        tithi_ends: lp.tithiEnds,
      };
    },
    [panchangByDate, location.lat, location.lng, location.timezone],
  );

  const festivalFor = useCallback(
    (iso: string): Festival | null => content.festivals[iso.slice(5)] ?? null,
    [content.festivals],
  );

  const drivesOnDate = useCallback(
    (iso: string): DonationDrive[] => content.donationDrives.filter((d) => d["date"] === iso),
    [content.donationDrives],
  );

  const drivesInMonth = useCallback(
    (year: number, month: number): DonationDrive[] => {
      const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
      return content.donationDrives.filter((d) => d["date"].startsWith(prefix));
    },
    [content.donationDrives],
  );

  const festivalsInMonth = useCallback(
    (year: number, month: number) => {
      const days = new Date(year, month + 1, 0).getDate();
      const out: { date: string; festival: Festival }[] = [];
      for (let d = 1; d <= days; d++) {
        const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const f = festivalFor(iso);
        if (f) out.push({ date: iso, festival: f });
      }
      return out;
    },
    [festivalFor],
  );

  return { location, panchangFor, festivalFor, drivesOnDate, drivesInMonth, festivalsInMonth };
}
