import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ParvaActivity } from "@/components/ParvaActivity";
import { DonationDriveCard } from "@/components/DonationDriveCard";
import { usePreferences } from "@/lib/preferences";
import { formatLongDate } from "@/lib/vedic-data";

import { publicContentQueryOptions } from "@/lib/cms";
import { useCalendarSources } from "@/lib/calendar-live";
import { isoInTz, nextAmavasya, zonedInstant } from "@/lib/astro";
import {
  MONTH_LABELS,
  WEEKDAY_LABELS,
  isEkadashi,
  monthGrid,
  tithiIndex,
  weekGrid,
} from "@/lib/calendar-data";

export const Route = createFileRoute("/calendar")({
  validateSearch: (search: Record<string, unknown>) => ({
    date:
      typeof search["date"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["date"])
        ? search["date"]
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Panchang Calendar & Hindu Festivals · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Browse the full Panchang by week or month — Tithi, Nakshatra, Muhurta, Rahu Kalam — with every major Hindu festival and vrata highlighted.",
      },
      { property: "og:title", content: "Panchang Calendar & Hindu Festivals · Aaryam Foundation" },
      {
        property: "og:description",
        content: "Week and month Panchang views with festivals, Ekadashi and Purnima marked.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicContentQueryOptions),
  component: CalendarPage,
});

type View = "week" | "month";

function CalendarPage() {
  const { mode } = usePreferences();
  const { location, panchangFor, festivalFor, drivesOnDate, drivesInMonth, festivalsInMonth } =
    useCalendarSources();
  const elder = mode === "elder";
  const today = isoInTz(new Date(), location.timezone);
  const { date } = Route.useSearch();
  const navigate = useNavigate({ from: "/calendar" });
  const selected = date ?? today;

  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState(() => {
    const [y, m] = selected.split("-").map(Number);
    return { year: y!, month: (m ?? 1) - 1 };
  });

  useEffect(() => {
    const [y, m] = selected.split("-").map(Number);
    setCursor({ year: y!, month: (m ?? 1) - 1 });
  }, [selected]);

  const selectDate = (nextDate: string) => {
    void navigate({ search: (prev) => ({ ...prev, date: nextDate }), replace: true });
  };

  const days = useMemo(
    () => (view === "week" ? weekGrid(selected) : monthGrid(cursor.year, cursor.month)),
    [view, selected, cursor],
  );
  const amavasyaDates = useMemo(() => {
    const dates = new Set<string>();
    const first = zonedInstant(days[0]!, "00:00", location.timezone);
    let lunarWindow = nextAmavasya(first, location);
    for (let i = 0; i < 2 && lunarWindow; i++) {
      dates.add(lunarWindow.startDate);
      dates.add(lunarWindow.endDate);
      lunarWindow = nextAmavasya(new Date(lunarWindow.end.getTime() + 60_000), location);
    }
    return dates;
  }, [days, location.lat, location.lng, location.timezone]);
  const festivals = festivalsInMonth(cursor.year, cursor.month);
  const detail = panchangFor(selected);
  const selectedFestival = festivalFor(selected);
  const selectedDrives = drivesOnDate(selected);
  const monthDrives = drivesInMonth(cursor.year, cursor.month);

  function shift(step: number) {
    if (view === "month") {
      const d = new Date(cursor.year, cursor.month + step, 1);
      setCursor({ year: d.getFullYear(), month: d.getMonth() });
      return;
    }
    const [y, m, dd] = selected.split("-").map(Number);
    const d = new Date(y!, (m ?? 1) - 1, (dd ?? 1) + step * 7);
    selectDate(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    );
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Panchang</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every day of the year, synced to your region — festivals marked in gold.
        </p>
      </header>

      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-border bg-card p-1">
          {(["week", "month"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={
                "rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors " +
                (view === v
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              {v}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            selectDate(today);
            const [y, m] = today.split("-").map(Number);
            setCursor({ year: y!, month: (m ?? 1) - 1 });
          }}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold tracking-wide uppercase text-muted-foreground hover:text-foreground"
        >
          Today
        </button>
      </div>

      <section className="rounded-3xl border border-border bg-card p-4 shadow-soft">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label={view === "month" ? "Previous month" : "Previous week"}
            onClick={() => shift(-1)}
            className="rounded-full border border-border p-2 hover:border-primary/50"
          >
            <ChevronLeft className="size-4" />
          </button>
          <p className="font-display text-base font-semibold">
            {view === "month"
              ? `${MONTH_LABELS[cursor.month]} ${cursor.year}`
              : `Week of ${formatLongDate(days[0]!)}`}
          </p>
          <button
            type="button"
            aria-label={view === "month" ? "Next month" : "Next week"}
            onClick={() => shift(1)}
            className="rounded-full border border-border p-2 hover:border-primary/50"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
          {WEEKDAY_LABELS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {days.map((iso) => {
            const [, m, d] = iso.split("-").map(Number);
            const outside = view === "month" && (m ?? 1) - 1 !== cursor.month;
            const fest = festivalFor(iso);
            const t = tithiIndex(iso);
            const hasDrive = drivesOnDate(iso).length > 0;
            const isSelected = iso === selected;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => selectDate(iso)}
                className={
                  "flex flex-col items-center justify-center rounded-xl border py-2 transition-colors " +
                  (elder ? "min-h-14 " : "min-h-12 ") +
                  (isSelected
                    ? "border-primary bg-primary/10 "
                    : fest
                      ? "border-gold/50 bg-gold/10 "
                      : "border-transparent hover:border-border ") +
                  (iso === today && !isSelected ? "ring-1 ring-primary/50 " : "") +
                  (outside ? "opacity-35" : "")
                }
              >
                <span className="text-sm font-semibold">{d}</span>
                {!elder && (
                  <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                    {fest && <span className="size-1.5 rounded-full bg-gold" />}
                    {isEkadashi(iso) && <span className="size-1.5 rounded-full bg-primary" />}
                    {(t === 15 || amavasyaDates.has(iso)) && (
                      <span className="size-1.5 rounded-full bg-muted-foreground" />
                    )}
                    {hasDrive && <span className="size-1.5 rounded-full bg-sky-500" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!elder && (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 text-[0.7rem] text-muted-foreground">
            <Legend color="bg-gold" label="Festival" />
            <Legend color="bg-primary" label="Ekadashi" />
            <Legend color="bg-muted-foreground" label="Purnima / Amavasya" />
            <Legend color="bg-sky-500" label="Dāna drive" />
          </div>
        )}
      </section>

      <article
        className={
          "rounded-3xl border p-5 shadow-soft " +
          (selectedFestival ? "border-gold/50 surface-dawn" : "border-border bg-card")
        }
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">{formatLongDate(selected)}</h2>
          {selected === today && (
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-wide text-primary-foreground uppercase">
              Today
            </span>
          )}
        </div>

        {selectedFestival && (
          <>
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-gold/40 bg-card/80 px-4 py-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" />
              <p className="text-sm">
                <span className="font-semibold">{selectedFestival.name}</span>
                <span className="text-muted-foreground"> — {selectedFestival.note}</span>
              </p>
            </div>
            <ParvaActivity date={selected} festival={selectedFestival} />
          </>
        )}

        {selectedDrives.map((d) => (
          <DonationDriveCard key={d.id} drive={d} />
        ))}


        <p className="mt-3 text-sm">
          <span className="font-semibold">{detail.tithi}</span> · {detail.nakshatra}
          {!elder && <span className="text-muted-foreground"> · {detail.navamsha}</span>}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Row label="Muhurta">
            {detail.auspicious_muhurta_start} – {detail.auspicious_muhurta_end}
          </Row>
          <Row label="Rahu Kalam">{detail.rahu_kalam}</Row>
          <Row label="Sunrise">{detail.sunrise}</Row>
          <Row label="Sunset">{detail.sunset}</Row>
          {!elder && detail.abhijit && <Row label="Abhijit">{detail.abhijit}</Row>}
          {!elder && detail.yamaganda && <Row label="Yamaganda">{detail.yamaganda}</Row>}
          {!elder && detail.gulika && <Row label="Gulika">{detail.gulika}</Row>}
          {!elder && detail.tithi_ends && <Row label="Tithi ends">{detail.tithi_ends}</Row>}
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          Times for {location.label} · {location.abbr}
        </p>

        {!elder && (
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">
            {detail.gurudev_daily_message}
          </p>
        )}
      </article>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-semibold">
          Occasions in {MONTH_LABELS[cursor.month]} {cursor.year}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Each parva carries an Aaryam Foundation programme — sign up or ask for a reminder right
          here.
        </p>
        {festivals.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No major parva this month — keep to the daily Sandhya practice.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {festivals.map(({ date, festival }) => (
              <li key={date} className="rounded-2xl border border-border p-4">
                <button
                  type="button"
                  onClick={() => selectDate(date)}
                  className="w-full text-left"
                >
                  <p className="text-xs tracking-wide text-muted-foreground uppercase">
                    {formatLongDate(date)}
                  </p>
                  <p className="mt-0.5 font-display text-base font-semibold">{festival.name}</p>
                  {!elder && (
                    <p className="mt-0.5 text-sm text-muted-foreground">{festival.note}</p>
                  )}
                </button>
                <ParvaActivity date={date} festival={festival} compact />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-semibold">
          Dāna drives in {MONTH_LABELS[cursor.month]} {cursor.year}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Eye camps, plantation, family adoption, goshala and stray care — each kept to its own
          class of giving.
        </p>
        {monthDrives.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No drive this month — the Dāna page keeps every class open all year.
          </p>
        ) : (
          monthDrives.map((d) => (
            <DonationDriveCard key={d.id} drive={d} showDate />
          ))
        )}
      </section>

    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={"size-1.5 rounded-full " + color} />
      {label}
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-0.5 font-semibold">{children}</dd>
    </div>
  );
}
