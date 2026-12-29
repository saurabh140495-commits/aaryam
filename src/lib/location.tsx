/**
 * Where the user observes from: travel override (GPS) → saved home city →
 * the phone's own time zone with a nearby reference city.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePreferences } from "@/lib/preferences";
import { tzAbbr, type Geo } from "@/lib/astro";

export type UserLocation = Geo & { label: string; abbr: string; source: "home" | "travel" | "device" };

const TRAVEL_KEY = "aaryam.travel.v1";

/** Reference cities for common zones, so unset visitors still get a sensible Panchang. */
const REF: Record<string, { label: string; lat: number; lng: number }> = {
  "Asia/Kolkata": { label: "New Delhi", lat: 28.6139, lng: 77.209 },
  "Asia/Calcutta": { label: "New Delhi", lat: 28.6139, lng: 77.209 },
  "Asia/Kathmandu": { label: "Kathmandu", lat: 27.7172, lng: 85.324 },
  "Asia/Dubai": { label: "Dubai", lat: 25.2048, lng: 55.2708 },
  "Asia/Muscat": { label: "Muscat", lat: 23.588, lng: 58.3829 },
  "Asia/Qatar": { label: "Doha", lat: 25.2854, lng: 51.531 },
  "Asia/Riyadh": { label: "Riyadh", lat: 24.7136, lng: 46.6753 },
  "Asia/Kuwait": { label: "Kuwait City", lat: 29.3759, lng: 47.9774 },
  "Asia/Bahrain": { label: "Manama", lat: 26.2285, lng: 50.586 },
  "Asia/Singapore": { label: "Singapore", lat: 1.3521, lng: 103.8198 },
  "Asia/Kuala_Lumpur": { label: "Kuala Lumpur", lat: 3.139, lng: 101.6869 },
  "Asia/Colombo": { label: "Colombo", lat: 6.9271, lng: 79.8612 },
  "Asia/Dhaka": { label: "Dhaka", lat: 23.8103, lng: 90.4125 },
  "Asia/Tokyo": { label: "Tokyo", lat: 35.6762, lng: 139.6503 },
  "Asia/Hong_Kong": { label: "Hong Kong", lat: 22.3193, lng: 114.1694 },
  "Europe/London": { label: "London", lat: 51.5072, lng: -0.1276 },
  "Europe/Berlin": { label: "Berlin", lat: 52.52, lng: 13.405 },
  "Europe/Paris": { label: "Paris", lat: 48.8566, lng: 2.3522 },
  "Europe/Amsterdam": { label: "Amsterdam", lat: 52.3676, lng: 4.9041 },
  "America/New_York": { label: "New York", lat: 40.7128, lng: -74.006 },
  "America/Toronto": { label: "Toronto", lat: 43.6532, lng: -79.3832 },
  "America/Chicago": { label: "Chicago", lat: 41.8781, lng: -87.6298 },
  "America/Denver": { label: "Denver", lat: 39.7392, lng: -104.9903 },
  "America/Los_Angeles": { label: "Los Angeles", lat: 34.0522, lng: -118.2437 },
  "America/Vancouver": { label: "Vancouver", lat: 49.2827, lng: -123.1207 },
  "Australia/Sydney": { label: "Sydney", lat: -33.8688, lng: 151.2093 },
  "Australia/Melbourne": { label: "Melbourne", lat: -37.8136, lng: 144.9631 },
  "Pacific/Auckland": { label: "Auckland", lat: -36.8485, lng: 174.7633 },
  "Africa/Johannesburg": { label: "Johannesburg", lat: -26.2041, lng: 28.0473 },
  "Africa/Nairobi": { label: "Nairobi", lat: -1.2921, lng: 36.8219 },
  "Indian/Mauritius": { label: "Port Louis", lat: -20.1609, lng: 57.5012 },
  "America/Port_of_Spain": { label: "Port of Spain", lat: 10.6549, lng: -61.5019 },
  "Pacific/Fiji": { label: "Suva", lat: -18.1248, lng: 178.4501 },
};

type Travel = Geo & { label: string };

const listeners = new Set<() => void>();
let travelCache: string | null | undefined;
function readTravel(): string | null {
  if (travelCache === undefined) {
    try {
      travelCache = window.localStorage.getItem(TRAVEL_KEY);
    } catch {
      travelCache = null;
    }
  }
  return travelCache;
}
function writeTravel(t: Travel | null) {
  travelCache = t ? JSON.stringify(t) : null;
  try {
    if (t) window.localStorage.setItem(TRAVEL_KEY, travelCache!);
    else window.localStorage.removeItem(TRAVEL_KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// Device fallback for zones outside REF: the country's centre from the place catalogue.
let deviceRef: { label: string; lat: number; lng: number } | null = null;
async function loadDeviceRef(tz: string) {
  const { Country } = await import("country-state-city");
  const c = Country.getAllCountries().find((x) => x.timezones?.some((z) => z.zoneName === tz));
  if (c) deviceRef = { label: c.name, lat: Number(c.latitude), lng: Number(c.longitude) };
  listeners.forEach((l) => l());
}

const SERVER_TZ = "Asia/Kolkata";

export function useUserLocation() {
  const { home } = usePreferences();
  const travelRaw = useSyncExternalStore(subscribe, readTravel, () => null);
  const [deviceTz, setDeviceTz] = useState(SERVER_TZ);
  const [, force] = useState(0);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || SERVER_TZ;
    setDeviceTz(tz);
    if (!REF[tz] && !deviceRef) void loadDeviceRef(tz).then(() => force((n) => n + 1));
  }, []);

  let loc: UserLocation;
  const travel = travelRaw ? (JSON.parse(travelRaw) as Travel) : null;
  if (travel) loc = { ...travel, abbr: tzAbbr(travel.timezone), source: "travel" };
  else if (home) loc = { ...home, abbr: tzAbbr(home.timezone), source: "home" };
  else {
    const ref = REF[deviceTz] ?? deviceRef ?? REF[SERVER_TZ]!;
    loc = { ...ref, timezone: deviceTz, abbr: tzAbbr(deviceTz), source: "device" };
  }

  const [locating, setLocating] = useState(false);

  const useCurrentLocation = useCallback(
    () =>
      new Promise<void>((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error("Location isn't available on this device."));
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude: lat, longitude: lng } = pos.coords;
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || SERVER_TZ;
            const label = await nearestCity(lat, lng, timezone);
            writeTravel({ lat, lng, timezone, label });
            setLocating(false);
            resolve();
          },
          (err) => {
            setLocating(false);
            reject(new Error(err.code === 1 ? "Location permission was declined." : "Couldn't find your location."));
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
        );
      }),
    [],
  );

  const clearTravel = useCallback(() => writeTravel(null), []);

  return { location: loc, locating, useCurrentLocation, clearTravel };
}

async function nearestCity(lat: number, lng: number, tz: string): Promise<string> {
  try {
    const { Country, City } = await import("country-state-city");
    const countries = Country.getAllCountries().filter((c) => c.timezones?.some((z) => z.zoneName === tz));
    let best: { name: string; d: number } | null = null;
    for (const c of countries) {
      for (const city of City.getCitiesOfCountry(c.isoCode) ?? []) {
        const d = (Number(city.latitude) - lat) ** 2 + (Number(city.longitude) - lng) ** 2;
        if (!best || d < best.d) best = { name: `${city.name}, ${c.name}`, d };
      }
    }
    return best?.name ?? "Current location";
  } catch {
    return "Current location";
  }
}
