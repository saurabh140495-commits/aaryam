import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Clock, MapPin } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export type Location = {
  timezone: string;
  tzAbbr: string;
  countryCode: string;
  country: string;
  stateCode: string;
  state: string;
  city: string;
  lat: number;
  lng: number;
};

type Csc = typeof import("country-state-city");

/** Common places for Jyotiṣa / Panchang calculation — quick setup. */
const QUICK: { label: string; city: string; state: string; country: string; tz: string; abbr: string }[] = [
  { label: "New Delhi", city: "New Delhi", state: "DL", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Mumbai", city: "Mumbai", state: "MH", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Varanasi", city: "Varanasi", state: "UP", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Ujjain", city: "Ujjain", state: "MP", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Chennai", city: "Chennai", state: "TN", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Kolkata", city: "Kolkata", state: "WB", country: "IN", tz: "Asia/Kolkata", abbr: "IST" },
  { label: "Kathmandu", city: "Kathmandu", state: "", country: "NP", tz: "Asia/Kathmandu", abbr: "NPT" },
  { label: "Dubai", city: "Dubai", state: "DU", country: "AE", tz: "Asia/Dubai", abbr: "GST" },
  { label: "Singapore", city: "Singapore", state: "", country: "SG", tz: "Asia/Singapore", abbr: "SGT" },
  { label: "London", city: "London", state: "ENG", country: "GB", tz: "Europe/London", abbr: "GMT/BST" },
  { label: "New York", city: "New York City", state: "NY", country: "US", tz: "America/New_York", abbr: "ET" },
  { label: "San Francisco", city: "San Francisco", state: "CA", country: "US", tz: "America/Los_Angeles", abbr: "PT" },
  { label: "Toronto", city: "Toronto", state: "ON", country: "CA", tz: "America/Toronto", abbr: "ET" },
  { label: "Sydney", city: "Sydney", state: "NSW", country: "AU", tz: "Australia/Sydney", abbr: "AEST" },
];

function intlAbbr(tz: string) {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}
function offset(tz: string) {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

export function formatLocation(l: Location) {
  const place = [l.city, l.state, l.country].filter(Boolean).join(", ");
  return `${place} · ${l.timezone} (${l.tzAbbr})`;
}

export function LocationPicker({
  onChange,
  initialRegion,
}: {
  onChange: (l: Location | null) => void;
  /** Saved region string (from formatLocation) to pre-fill on retake. */
  initialRegion?: string | undefined;
}) {
  const [csc, setCsc] = useState<Csc | null>(null);
  const [loc, setLoc] = useState<Partial<Location>>({});

  useEffect(() => {
    void import("country-state-city").then(setCsc);
  }, []);

  // Pre-fill the dropdowns from the saved region once the place data loads.
  useEffect(() => {
    if (!csc || !initialRegion) return;
    const m = initialRegion.match(/^(.*?)\s·\s(\S+)\s\((.*)\)$/);
    if (!m) return;
    const [, place, tz, abbr] = m;
    const parts = place!.split(",").map((s) => s.trim()).filter(Boolean);
    const country = csc.Country.getAllCountries().find((c) => c.name === parts[parts.length - 1]);
    if (!country) return;
    const states = csc.State.getStatesOfCountry(country.isoCode);
    let state = parts.length >= 3 ? states.find((s) => s.name === parts[parts.length - 2]) : undefined;
    let city = parts.length >= 3 ? parts[0] : "";
    if (parts.length === 2) {
      state = states.find((s) => s.name === parts[0]);
      if (!state) city = parts[0]!;
    }
    setLoc((cur) =>
      cur.timezone
        ? cur
        : {
            timezone: tz!,
            tzAbbr: abbr!,
            countryCode: country.isoCode,
            country: country.name,
            stateCode: state?.isoCode ?? "",
            state: state?.name ?? "",
            city: city ?? "",
          },
    );
  }, [csc, initialRegion]);

  const update = (next: Partial<Location>) => {
    setLoc(next);
    onChange(next.timezone && next.countryCode ? (next as Location) : null);
  };

  const countries = useMemo(() => csc?.Country.getAllCountries() ?? [], [csc]);

  // Timezone catalogue with friendly abbreviations from the country data.
  const zones = useMemo(() => {
    const map = new Map<string, { abbr: string; countryCode: string; country: string }>();
    for (const c of countries)
      for (const z of c.timezones ?? [])
        if (!map.has(z.zoneName))
          map.set(z.zoneName, { abbr: z.abbreviation, countryCode: c.isoCode, country: c.name });
    return [...map.entries()]
      .map(([zone, v]) => ({ zone, ...v, offset: offset(zone) }))
      .sort((a, b) => a.zone.localeCompare(b.zone));
  }, [countries]);

  const states = useMemo(
    () => (csc && loc.countryCode ? csc.State.getStatesOfCountry(loc.countryCode) : []),
    [csc, loc.countryCode],
  );
  const cities = useMemo(() => {
    if (!csc || !loc.countryCode) return [];
    return loc.stateCode
      ? csc.City.getCitiesOfState(loc.countryCode, loc.stateCode)
      : states.length === 0
        ? (csc.City.getCitiesOfCountry(loc.countryCode) ?? [])
        : [];
  }, [csc, loc.countryCode, loc.stateCode, states.length]);

  const pickQuick = (q: (typeof QUICK)[number]) => {
    const c = countries.find((x) => x.isoCode === q.country);
    const s = q.state && csc ? csc.State.getStateByCodeAndCountry(q.state, q.country) : undefined;
    const pool = csc
      ? s
        ? csc.City.getCitiesOfState(q.country, s.isoCode)
        : (csc.City.getCitiesOfCountry(q.country) ?? [])
      : [];
    const hit = pool.find((x) => x.name === q.city);
    const ll = hit
      ? { lat: Number(hit.latitude), lng: Number(hit.longitude) }
      : s
        ? { lat: Number(s.latitude), lng: Number(s.longitude) }
        : { lat: Number(c?.latitude ?? 0), lng: Number(c?.longitude ?? 0) };
    update({
      ...ll,
      timezone: q.tz,
      tzAbbr: q.abbr,
      countryCode: q.country,
      country: c?.name ?? q.country,
      stateCode: s?.isoCode ?? "",
      state: s?.name ?? "",
      city: q.city,
    });
  };

  const pickZone = (zone: string) => {
    const z = zones.find((x) => x.zone === zone);
    if (!z) return;
    const zc = countries.find((x) => x.isoCode === z.countryCode);
    update({
      lat: Number(zc?.latitude ?? 0),
      lng: Number(zc?.longitude ?? 0),
      timezone: zone,
      tzAbbr: z.abbr || intlAbbr(zone),
      countryCode: z.countryCode,
      country: z.country,
      stateCode: "",
      state: "",
      city: "",
    });
  };

  const pickCountry = (iso: string) => {
    const c = countries.find((x) => x.isoCode === iso);
    if (!c) return;
    const sameTz = c.timezones?.find((z) => z.zoneName === loc.timezone);
    const tz = sameTz ?? c.timezones?.[0];
    update({
      lat: Number(c.latitude),
      lng: Number(c.longitude),
      timezone: tz?.zoneName ?? loc.timezone ?? "UTC",
      tzAbbr: tz?.abbreviation ?? loc.tzAbbr ?? "UTC",
      countryCode: iso,
      country: c.name,
      stateCode: "",
      state: "",
      city: "",
    });
  };

  const quickActive = (q: (typeof QUICK)[number]) =>
    loc.city === q.city && loc.countryCode === q.country;

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs text-muted-foreground">Quick pick</p>
        <div className="grid grid-cols-2 gap-2">
          {QUICK.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={!csc}
              onClick={() => pickQuick(q)}
              aria-pressed={quickActive(q)}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-50",
                quickActive(q)
                  ? "border-primary bg-primary text-primary-foreground shadow-soft"
                  : "border-border bg-card text-foreground hover:border-primary/50",
              )}
            >
              <span className="block text-sm font-semibold">{q.label}</span>
              <span
                className={cn(
                  "block text-[11px]",
                  quickActive(q) ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {q.tz} · {q.abbr}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-card/70 p-3">
        <p className="text-xs text-muted-foreground">Not listed? Pick it yourself</p>
        <Combo
          icon={<Clock className="size-4" />}
          placeholder={csc ? "Timezone" : "Loading places…"}
          search="Search timezone, e.g. Kolkata or IST"
          value={loc.timezone ? `${loc.timezone} (${loc.tzAbbr})` : ""}
          disabled={!csc}
          options={zones.map((z) => ({
            value: z.zone,
            label: z.zone.replace(/_/g, " "),
            hint: `${z.abbr} · ${z.offset}`,
            keywords: [z.abbr, z.country, z.offset],
          }))}
          selected={loc.timezone}
          onSelect={pickZone}
        />
        <Combo
          icon={<MapPin className="size-4" />}
          placeholder="Country"
          search="Search country"
          value={loc.country ?? ""}
          disabled={!csc}
          options={countries.map((c) => ({
            value: c.isoCode,
            label: `${c.flag} ${c.name}`,
            keywords: [c.name, c.isoCode],
          }))}
          selected={loc.countryCode}
          onSelect={pickCountry}
        />
        {states.length > 0 && (
          <Combo
            placeholder="State / province"
            search="Search state"
            value={loc.state ?? ""}
            options={states.map((s) => ({ value: s.isoCode, label: s.name, keywords: [s.name] }))}
            selected={loc.stateCode}
            onSelect={(code) => {
              const s = states.find((x) => x.isoCode === code);
              update({
                ...loc,
                stateCode: code,
                state: s?.name ?? "",
                city: "",
                ...(s ? { lat: Number(s.latitude), lng: Number(s.longitude) } : {}),
              });
            }}
          />
        )}
        {cities.length > 0 && (
          <Combo
            placeholder="City (optional)"
            search="Search city"
            value={loc.city ?? ""}
            options={cities.map((c) => ({ value: c.name, label: c.name, keywords: [c.name] }))}
            selected={loc.city}
            onSelect={(name) => {
              const hit = cities.find((x) => x.name === name);
              update({
                ...loc,
                city: name,
                ...(hit ? { lat: Number(hit.latitude), lng: Number(hit.longitude) } : {}),
              });
            }}
          />
        )}
      </div>

      {loc.timezone && (
        <p className="rounded-xl border border-gold/40 bg-card px-4 py-3 text-sm">
          <span className="font-semibold">{formatLocation(loc as Location)}</span>
        </p>
      )}
    </div>
  );
}

type Option = { value: string; label: string; hint?: string; keywords?: string[] };

function Combo({
  icon,
  placeholder,
  search,
  value,
  options,
  selected,
  onSelect,
  disabled,
}: {
  icon?: React.ReactNode;
  placeholder: string;
  search: string;
  value: string;
  options: Option[];
  selected?: string | undefined;
  onSelect: (v: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className="flex h-12 w-full items-center gap-2 rounded-xl border border-border bg-background px-3 text-left text-sm transition-colors hover:border-primary/50 disabled:opacity-50"
        >
          {icon && <span className="text-muted-foreground">{icon}</span>}
          <span className={cn("flex-1 truncate", !value && "text-muted-foreground")}>
            {value || placeholder}
          </span>
          <ChevronsUpDown className="size-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder={search} />
          <CommandList className="max-h-64">
            <CommandEmpty>No match found.</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={`${o.label} ${o.value}`}
                  keywords={o.keywords ?? []}
                  onSelect={() => {
                    onSelect(o.value);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn("size-4", selected === o.value ? "opacity-100" : "opacity-0")}
                  />
                  <span className="flex-1 truncate">{o.label}</span>
                  {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
