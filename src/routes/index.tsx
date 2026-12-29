import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Flame, Mic2, Sunrise, Sunset, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { BirthdayCard } from "@/components/BirthdayCard";
import { AmavasyaBanner } from "@/components/AmavasyaBanner";
import { ageFromDob, birthdayGuidance, isBirthdayToday } from "@/lib/birthday";
import { LiveEventAlerts } from "@/components/LiveEventAlerts";
import { usePreferences } from "@/lib/preferences";
import logoAsset from "@/assets/aaryam-logo.png.asset.json";
import { formatLongDate, satsangToday } from "@/lib/vedic-data";
import { publicContentQueryOptions, useContent } from "@/lib/cms";
import { EventTime } from "@/components/EventTime";
import { useCalendarSources } from "@/lib/calendar-live";
import { isoInTz } from "@/lib/astro";
import { getPracticeStats } from "@/lib/chant.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today's Muhurta & Satsang · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Daily Panchang, auspicious Muhurta timings, Gurudev Aaryam's message, guided rituals and chant practice — in one calm mobile app.",
      },
      { property: "og:title", content: "Today's Muhurta & Satsang · Aaryam Foundation" },
      {
        property: "og:description",
        content:
          "Daily Panchang, auspicious Muhurta, Gurudev's message and guided Vedic rituals for every household.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicContentQueryOptions),
  component: Home,
});

function Home() {
  const { mode, demographics } = usePreferences();
  const { rituals, chants } = useContent();
  const { panchangFor, location } = useCalendarSources();
  const today = isoInTz(new Date(), location.timezone);
  const p = panchangFor(today);
  const firstRitual = rituals[0];
  const firstChant = chants[0];
  const elder = mode === "elder";
  const birthdayToday = demographics?.dob ? isBirthdayToday(demographics.dob) : false;

  const { data: stats } = useQuery({
    queryKey: ["practice-stats"],
    queryFn: getPracticeStats,
    staleTime: 15_000,
  });

  const currentStreak = stats?.currentStreak ?? 0;
  const cycleProgress = stats?.cycleProgress ?? 0;
  const todayCompleted = stats?.todayCompleted ?? false;
  const totalDays = stats?.totalDays ?? 21;

  useEffect(() => {
    if (!birthdayToday || !demographics?.dob) return;
    toast.success("Janma-dina blessings 🌼", {
      description: birthdayGuidance(ageFromDob(demographics.dob)).adminMessage,
      duration: 9000,
    });
  }, [birthdayToday, demographics?.dob]);

  return (
    <div className="space-y-5">
      {birthdayToday && demographics?.dob && <BirthdayCard dob={demographics.dob} />}

      <AmavasyaBanner location={location} elder={elder} />

      <section className="surface-plate overflow-hidden rounded-3xl border border-gold/30 px-5 py-6 text-center shadow-lift">
        <img
          src={logoAsset.url}
          alt="Aaryam Foundation logo"
          className="mx-auto h-10 w-auto sm:h-12"
          width={218}
          height={57}
        />
        <p className="mt-3 font-display text-sm tracking-[0.25em] text-gold uppercase">
          Aaryam Foundation
        </p>
        <p className="mt-1 text-xs opacity-70">
          Sanātana wisdom for every home · {formatLongDate(p.date)}
        </p>
      </section>

      <section className="surface-dawn rounded-3xl border border-border p-5 shadow-soft">
        <p className="text-xs tracking-widest text-muted-foreground uppercase">
          {formatLongDate(p.date)}
        </p>
        <h1 className="mt-1 text-2xl leading-snug font-semibold">
          Daily Panchang · Aaryam Foundation
        </h1>
        <h2 className="mt-1 text-lg leading-snug font-semibold">
          {p.tithi}
          <span className="text-muted-foreground"> · </span>
          <span className="text-primary">{p.nakshatra}</span>
        </h2>
        {!elder && (
          <p className="mt-1 text-sm text-muted-foreground">
            {p.navamsha}
            {demographics?.region ? ` · Panchang for ${demographics.region}` : null}
          </p>
        )}

        <div className="mt-4 rounded-2xl border border-gold/40 bg-card/80 p-4">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">
            Auspicious Muhurta
          </p>
          <p className="mt-1 text-xl font-semibold">
            {p.auspicious_muhurta_start} – {p.auspicious_muhurta_end}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Brahma Muhurta — the finest window for chanting and meditation today.
          </p>
          {!elder && p.abhijit && (
            <p className="mt-2 text-sm">
              <span className="font-semibold">Abhijit Muhurta</span> {p.abhijit}
            </p>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Fact icon={<Sunrise className="size-4 text-primary" />} label="Sunrise" value={p.sunrise} />
          <Fact icon={<Sunset className="size-4 text-primary" />} label="Sunset" value={p.sunset} />
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p className="text-sm">
            <span className="font-semibold">Rahu Kalam</span> {p.rahu_kalam} — avoid beginning new
            work.
          </p>
        </div>
        {!elder && p.yamaganda && (
          <p className="mt-2 text-xs text-muted-foreground">
            Yamaganda {p.yamaganda} · Gulika {p.gulika}
            {p.tithi_ends ? ` · Tithi ends ${p.tithi_ends}` : ""}
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Calculated for {location.label} · {location.abbr} (Lahiri)
        </p>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Gurudev Aaryam's message
        </p>
        <p className="mt-2 font-display text-lg leading-relaxed">
          “{p.gurudev_daily_message}”
        </p>
      </section>

      <LiveEventAlerts />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Today's Satsang
        </p>
        <h2 className="mt-1 text-lg font-semibold">{satsangToday.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{satsangToday.theme}</p>
        <p className="mt-3 text-sm">
          <span className="text-primary"><EventTime date={today} time={satsangToday.time} /></span> ·{" "}
          {satsangToday.venue}
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Begin today</h2>
        <div className={elder ? "space-y-3" : "grid grid-cols-2 gap-3"}>
          {firstRitual && (
            <ActionCard
              to="/rituals"
              icon={<Flame className="size-5 text-primary" />}
              title={firstRitual.title}
              detail={`${firstRitual.duration_minutes} min · ${firstRitual.category}`}
            />
          )}
          {firstChant && (
            <ActionCard
              to="/practice"
              icon={<Mic2 className="size-5 text-primary" />}
              title={firstChant.title}
              detail={`${firstChant.recommended_count} repetitions`}
            />
          )}
        </div>
      </section>

      {!elder && (
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Your sadhana streak</h2>
            <span className="text-sm font-semibold text-primary">
              {cycleProgress} of {totalDays} days
            </span>
          </div>
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: totalDays }).map((_, i) => (
              <span
                key={i}
                className={
                  "h-8 flex-1 rounded-md transition-all " +
                  (i < cycleProgress
                    ? "surface-ember shadow-sm"
                    : i === cycleProgress && !todayCompleted
                    ? "border-2 border-dashed border-primary/50 bg-primary/10"
                    : "bg-muted")
                }
                title={`Day ${i + 1}`}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {todayCompleted
              ? "🔥 Today's sadhana is completed! Keep the sacred flow alive."
              : currentStreak > 0
              ? `Complete one chant round today to keep your ${currentStreak}-day streak alive.`
              : "Complete one chant round today to begin your 21-day sadhana journey."}
          </p>
        </section>
      )}
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/80 px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function ActionCard({
  to,
  icon,
  title,
  detail,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <Link
      to={to}
      className="block rounded-2xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary/50"
    >
      {icon}
      <p className="mt-2 font-display text-base leading-snug font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </Link>
  );
}
