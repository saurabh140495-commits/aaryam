/**
 * Location-aware Panchang maths (Lahiri ayanāṃśa).
 *
 * Sunrise/sunset come from the observer's latitude/longitude; Kalams and
 * Muhurtas are fractions of that local daylight; the Tithi/Nakshatra of the
 * day are those prevailing at local sunrise. All clock times are rendered in
 * the observer's IANA time zone.
 */
import * as Astronomy from "astronomy-engine";

export type Geo = { lat: number; lng: number; timezone: string };

export type AmavasyaWindow = {
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
};

/** Minutes east of UTC for `tz` at instant `at`. */
export function tzOffsetMinutes(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The UTC instant of a wall-clock date + "HH:MM" in `tz`. */
export function zonedInstant(iso: string, hhmm: string, tz: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y!, m! - 1, d!, h ?? 0, mi ?? 0);
  const off1 = tzOffsetMinutes(tz, new Date(guess));
  const t = guess - off1 * 60000;
  const off2 = tzOffsetMinutes(tz, new Date(t));
  return new Date(guess - off2 * 60000);
}

export function formatClock(at: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
}

export function isoInTz(at: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

export function tzAbbr(tz: string, at = new Date()): string {
  const known: Record<string, string> = {
    "Asia/Kolkata": "IST",
    "Asia/Calcutta": "IST",
    "Asia/Kathmandu": "NPT",
    "Asia/Dubai": "GST",
    "Asia/Singapore": "SGT",
  };
  if (known[tz]) return known[tz]!;
  try {
    const v = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value;
    return v ?? tz;
  } catch {
    return tz;
  }
}

const TITHI = [
  "Pratipada", "Dvitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami",
  "Ashtami", "Navami", "Dashami", "Ekadashi", "Dvadashi", "Trayodashi", "Chaturdashi",
];
const NAKSHATRA = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya",
  "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati",
  "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
  "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];
const RASHI = [
  "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
  "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena",
];

export function tithiName(index: number): string {
  // index 0..29
  if (index === 14) return "Purnima";
  if (index === 29) return "Amavasya";
  return `${index < 15 ? "Shukla" : "Krishna"} ${TITHI[index % 15]}`;
}

/** Lahiri ayanāṃśa in degrees (linear approximation, accurate to ~1′ this century). */
export function lahiri(at: Date): number {
  const years = (at.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400000);
  return 23.85305 + years * (50.2788 / 3600);
}

const RAHU = [8, 2, 7, 5, 6, 4, 3]; // Sun..Sat, 1-based eighth of daylight
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

export type LocalPanchang = {
  sunrise: string;
  sunset: string;
  brahmaStart: string;
  brahmaEnd: string;
  abhijit: string;
  rahu: string;
  yamaganda: string;
  gulika: string;
  tithi: string;
  tithiEnds: string;
  nakshatra: string;
  navamsha: string;
};

const cache = new Map<string, LocalPanchang | null>();
const amavasyaCache = new Map<string, AmavasyaWindow | null>();

/** The current or next Amāvasyā tithi (348°–360° Moon–Sun elongation). */
export function nextAmavasya(at: Date, geo: Geo): AmavasyaWindow | null {
  const phase = Astronomy.MoonPhase(at);
  const monthKey = `${at.getUTCFullYear()}-${at.getUTCMonth()}|${geo.timezone}|${Math.floor(phase / 12)}`;
  if (amavasyaCache.has(monthKey)) return amavasyaCache.get(monthKey) ?? null;

  let out: AmavasyaWindow | null = null;
  try {
    const endSearch = Astronomy.SearchMoonPhase(0, at, phase >= 348 ? 3 : 35);
    if (endSearch) {
      const end = endSearch.date;
      const beforeEnd = new Date(end.getTime() - 3 * 86400000);
      const startSearch = Astronomy.SearchMoonPhase(348, beforeEnd, 4);
      if (startSearch) {
        const start = startSearch.date;
        out = {
          start,
          end,
          startDate: isoInTz(start, geo.timezone),
          endDate: isoInTz(end, geo.timezone),
          startTime: formatClock(start, geo.timezone),
          endTime: formatClock(end, geo.timezone),
        };
      }
    }
  } catch {
    out = null;
  }

  amavasyaCache.set(monthKey, out);
  return out;
}

export function localPanchang(iso: string, geo: Geo): LocalPanchang | null {
  const key = `${iso}|${geo.lat.toFixed(2)}|${geo.lng.toFixed(2)}|${geo.timezone}`;
  if (cache.has(key)) return cache.get(key)!;
  let out: LocalPanchang | null = null;
  try {
    const observer = new Astronomy.Observer(geo.lat, geo.lng, 0);
    const midnight = zonedInstant(iso, "00:00", geo.timezone);
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, midnight, 1.2);
    const set = rise
      ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise.date, 1)
      : null;
    if (rise && set) {
      const r = rise.date.getTime();
      const s = set.date.getTime();
      const tz = geo.timezone;
      const c = (ms: number) => formatClock(new Date(ms), tz);
      const day = s - r;
      const dow = new Date(`${iso}T12:00:00Z`).getUTCDay();
      const part = (n: number) => `${c(r + ((n - 1) * day) / 8)} – ${c(r + (n * day) / 8)}`;

      const phase = Astronomy.MoonPhase(rise.date); // 0..360 elongation
      const tIdx = Math.floor(phase / 12) % 30;
      const nextEdge = ((tIdx + 1) * 12) % 360;
      const end = Astronomy.SearchMoonPhase(nextEdge, rise.date, 2);
      const endIso = end ? isoInTz(end.date, tz) : iso;
      const tithiEnds = end
        ? `${c(end.date.getTime())}${endIso !== iso ? " (next day)" : ""}`
        : "";

      const moonLon = Astronomy.EclipticGeoMoon(rise.date).lon;
      const sid = (((moonLon - lahiri(rise.date)) % 360) + 360) % 360;
      const nIdx = Math.floor(sid / (360 / 27));
      const navIdx = Math.floor(sid / (360 / 108)) % 12;

      out = {
        sunrise: c(r),
        sunset: c(s),
        brahmaStart: c(r - 96 * 60000),
        brahmaEnd: c(r - 48 * 60000),
        abhijit: `${c(r + (7 * day) / 15)} – ${c(r + (8 * day) / 15)}`,
        rahu: part(RAHU[dow]!),
        yamaganda: part(YAMA[dow]!),
        gulika: part(GULIKA[dow]!),
        tithi: tithiName(tIdx),
        tithiEnds,
        nakshatra: NAKSHATRA[nIdx] ?? "",
        navamsha: `${RASHI[navIdx]} Navamsha`,
      };
    }
  } catch {
    out = null;
  }
  cache.set(key, out);
  return out;
}

/** Clock-based Foundation events: one instant, shown in the user's zone and the venue's. */
export function eventTimes(
  iso: string,
  time: string,
  venueTz: string,
  userTz: string,
): { local: string; localDate: string; venue: string; sameZone: boolean; at: Date } | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!m || !iso) return null;
  const at = zonedInstant(iso, `${m[1]}:${m[2]}`, venueTz);
  const localDate = isoInTz(at, userTz);
  return {
    at,
    local: `${formatClock(at, userTz)} ${tzAbbr(userTz, at)}`,
    localDate,
    venue: `${formatClock(at, venueTz)} ${tzAbbr(venueTz, at)}`,
    sameZone: tzOffsetMinutes(userTz, at) === tzOffsetMinutes(venueTz, at),
  };
}
