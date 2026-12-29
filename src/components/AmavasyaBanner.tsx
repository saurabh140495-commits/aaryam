import { Link } from "@tanstack/react-router";
import { ArrowRight, Moon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { nextAmavasya, tzAbbr, type Geo } from "@/lib/astro";
import { formatLongDate } from "@/lib/vedic-data";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function remainingLabel(ms: number, simple: boolean): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / MINUTE));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return simple ? `${days} ${days === 1 ? "day" : "days"}` : `${days}d ${hours}h`;
  if (hours > 0) return simple ? `${hours} ${hours === 1 ? "hour" : "hours"}` : `${hours}h ${minutes}m`;
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

export function AmavasyaBanner({ location, elder }: { location: Geo & { label: string }; elder: boolean }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const timer = globalThis.setInterval(refresh, MINUTE);
    return () => globalThis.clearInterval(timer);
  }, []);

  const amavasya = useMemo(
    () => (now ? nextAmavasya(now, location) : null),
    [now, location.lat, location.lng, location.timezone],
  );

  if (!now || !amavasya) return null;

  const underway = now >= amavasya.start && now < amavasya.end;
  const target = underway ? amavasya.end : amavasya.start;
  const status = underway
    ? `Amāvasyā is underway · ends in ${remainingLabel(target.getTime() - now.getTime(), elder)}`
    : `Begins in ${remainingLabel(target.getTime() - now.getTime(), elder)}`;
  const approachStart = amavasya.start.getTime() - 7 * DAY;
  const progress = underway
    ? 100
    : Math.max(4, Math.min(100, ((now.getTime() - approachStart) / (7 * DAY)) * 100));
  const dateText =
    amavasya.startDate === amavasya.endDate
      ? formatLongDate(amavasya.startDate)
      : `${formatLongDate(amavasya.startDate)} – ${formatLongDate(amavasya.endDate)}`;

  return (
    <section className="surface-plate overflow-hidden rounded-3xl border border-gold/40 p-5 shadow-lift">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold">
          <Moon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">Upcoming Amāvasyā</p>
          <h2 className="mt-1 text-xl leading-snug font-semibold">{dateText}</h2>
          <p className="mt-1 text-sm font-semibold" aria-live="polite">{status}</p>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-foreground/15" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="text-sm">
          <p>
            {amavasya.startTime} – {amavasya.endTime} {tzAbbr(location.timezone, amavasya.start)}
          </p>
          <p className="mt-0.5 text-xs opacity-70">For {location.label} · Lahiri</p>
        </div>
        <Button asChild size="sm" variant="secondary">
          <Link to="/calendar" search={{ date: amavasya.startDate }}>
            View in calendar <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}