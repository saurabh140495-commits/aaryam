import { useState } from "react";
import { BellRing, CalendarCheck, Clock, MapPin, HandHeart } from "lucide-react";
import { toast } from "sonner";

import { useEventAlerts } from "@/lib/event-alerts";
import { usePreferences } from "@/lib/preferences";
import { formatLongDate } from "@/lib/vedic-data";
import type { Festival } from "@/lib/calendar-data";
import { EventTime, useEventTime } from "@/components/EventTime";

function minutesToLabel(m: number): string {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} hr ${rest} min` : `${h} hr`;
}

/**
 * The Aaryam Foundation programme for a parva, with sign-up / notify controls
 * wired to the same alert store used by the live-stream section.
 */
export function ParvaActivity({
  date,
  festival,
  compact = false,
}: {
  date: string;
  festival: Festival;
  compact?: boolean;
}) {
  const { mode } = usePreferences();
  const elder = mode === "elder";
  const { registered, isSubscribed, register, toggleEvent } = useEventAlerts();
  const activity = festival.activity;
  const subscribed = activity ? isSubscribed(activity.eventId) : false;
  const when = useEventTime(date, activity?.time ?? "", activity?.timezone);

  const [askDetails, setAskDetails] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");

  function join() {
    if (!activity) return;
    if (!registered) {
      setAskDetails(true);
      return;
    }
    void toggleEvent(activity.eventId, activity.title, date, "parva");
    toast[subscribed ? "message" : "success"](
      subscribed ? "Reminder removed" : `You are signed up for ${activity.title}`,
      {
        description: subscribed
          ? `${festival.name} · ${formatLongDate(date)}`
          : `We will alert you before ${when.primary} on ${formatLongDate(when.localDate)}.`,
      },
    );
  }

  if (!activity) return null;

  return (
    <div className="mt-3 rounded-2xl border border-gold/40 bg-card/80 p-4">
      <p className="text-xs font-semibold tracking-widest text-gold uppercase">
        Aaryam Foundation activity
      </p>
      <h3 className="mt-1 font-display text-base leading-snug font-semibold">{activity.title}</h3>

      <ul className="mt-2 space-y-1.5 text-sm">
        <li className="flex items-center gap-2">
          <Clock className="size-4 shrink-0 text-primary" />
          <EventTime date={date} time={activity.time} tz={activity.timezone} />
          <span className="text-muted-foreground">
            · {minutesToLabel(activity.duration_minutes)}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
          <span className="text-muted-foreground">{activity.venue}</span>
        </li>
        {!elder && !compact && (
          <li className="flex items-start gap-2">
            <HandHeart className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="text-muted-foreground">Seva: {activity.seva}</span>
          </li>
        )}
      </ul>

      {askDetails && !registered ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (contact.trim().length < 6) {
              toast.error("Please add a mobile number or email so we can alert you.");
              return;
            }
            register(name.trim() || "Sādhaka", contact.trim(), [activity.eventId]);
            setAskDetails(false);
            toast.success(`You are signed up for ${activity.title}`, {
              description: `We will alert you before ${when.primary} on ${formatLongDate(when.localDate)}.`,
            });
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-base outline-none focus:border-primary"
          />
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Mobile or email"
            className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-base outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Confirm sign-up
            </button>
            <button
              type="button"
              onClick={() => setAskDetails(false)}
              className="rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={join}
          className={
            "mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors " +
            (subscribed
              ? "border border-primary/50 bg-primary/10 text-primary"
              : "bg-primary text-primary-foreground")
          }
        >
          {subscribed ? <CalendarCheck className="size-4" /> : <BellRing className="size-4" />}
          {subscribed
            ? "You're signed up — tap to remove"
            : activity.registration
              ? "Reserve my place & notify me"
              : "Notify me"}
        </button>
      )}

      {!elder && activity.registration && !subscribed && (
        <p className="mt-2 text-xs text-muted-foreground">
          In-person seats are limited — sign-up confirms your place and sends a reminder.
        </p>
      )}
    </div>
  );
}
