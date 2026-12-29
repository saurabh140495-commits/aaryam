import { useEffect, useState } from "react";
import { BellRing, Radio, X } from "lucide-react";
import { toast } from "sonner";

import { useEventAlerts } from "@/lib/event-alerts";
import { formatLongDate, type LiveEvent } from "@/lib/vedic-data";
import { useContent } from "@/lib/cms";
import { usePreferences } from "@/lib/preferences";
import { EventTime } from "@/components/EventTime";

export function LiveEventAlerts() {
  const { mode } = usePreferences();
  const { liveEvents } = useContent();
  const elder = mode === "elder";
  const { ready, signup, registered, isSubscribed, register, toggleEvent, unsubscribeAll } =
    useEventAlerts();

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [pushEvent, setPushEvent] = useState<LiveEvent | null>(null);

  useEffect(() => {
    if (!ready || !registered || signup.eventIds.length === 0) return;
    const next = liveEvents.find((e) => signup.eventIds.includes(e.id));
    if (!next) return;
    const t = window.setTimeout(() => setPushEvent(next), 1200);
    return () => window.clearTimeout(t);
  }, [ready, registered, signup.eventIds]);

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <span className="surface-ember grid size-10 shrink-0 place-items-center rounded-full">
          <Radio className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Live stream alerts</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Sign up once and we will remind you before every satsang and puja streamed live.
          </p>
        </div>
      </div>

      {!registered ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (contact.trim().length < 6) {
              toast.error("Please add a mobile number or email so we can alert you.");
              return;
            }
            void register(
              name.trim() || "Sādhaka",
              contact.trim(),
              liveEvents.map((ev) => ev.id),
            );
            toast.success("Alerts switched on for all live events");
          }}
        >
          <label className="block">
            <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              Your name
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sādhaka"
              className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-base outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              Mobile or email
            </span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="98765 43210"
              className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-base outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <BellRing className="size-4" />
            Sign up for event alerts
          </button>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gold/40 bg-background px-4 py-3">
          <p className="text-sm">
            Alerts on for <span className="font-semibold">{signup.name}</span> ·{" "}
            <span className="text-muted-foreground">{signup.contact}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              unsubscribeAll();
              toast("Alerts turned off");
            }}
            className="ml-auto rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
          >
            Turn off
          </button>
        </div>
      )}

      <ul className={elder ? "mt-4 space-y-3" : "mt-4 space-y-2"}>
        {liveEvents.map((ev) => {
          const on = isSubscribed(ev.id);
          return (
            <li
              key={ev.id}
              className="rounded-2xl border border-border bg-background/60 px-4 py-3"
            >
              <p className="text-xs tracking-widest text-muted-foreground uppercase">
                <EventTime date={ev.date} time={ev.time} tz={ev.timezone} withDate />
              </p>
              <p className="mt-1 font-display text-base leading-snug font-semibold">{ev.title}</p>
              {!elder && (
                <p className="mt-1 text-sm text-muted-foreground">{ev.description}</p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{ev.channel}</span>
                <button
                  type="button"
                  onClick={() => {
                    void toggleEvent(ev.id, ev.title, ev.date, "live");
                    toast[on ? "message" : "success"](
                      on ? `Reminder removed · ${ev.title}` : `Reminder set · ${ev.title}`,
                    );
                  }}
                  className={
                    "ml-auto shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors " +
                    (on
                      ? "bg-primary text-primary-foreground"
                      : "border border-border hover:bg-accent")
                  }
                >
                  {on ? "Alert on" : "Notify me"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {pushEvent && (
        <div className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-md px-4">
          <div className="surface-dawn flex items-start gap-3 rounded-2xl border border-gold/50 p-4 shadow-soft">
            <span className="surface-ember grid size-9 shrink-0 place-items-center rounded-full">
              <BellRing className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                Aaryam Foundation · live soon
              </p>
              <p className="mt-1 text-sm font-semibold">{pushEvent.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Begins <EventTime date={pushEvent.date} time={pushEvent.time} tz={pushEvent.timezone} /> ·{" "}
                {pushEvent.channel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPushEvent(null)}
              aria-label="Dismiss notification"
              className="ml-auto shrink-0 rounded-full p-1 text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
