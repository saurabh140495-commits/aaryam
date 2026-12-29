import { BellRing, Clock, HandCoins, MapPin, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { useEventAlerts } from "@/lib/event-alerts";
import { formatLongDate } from "@/lib/vedic-data";
import { EventTime } from "@/components/EventTime";
import {
  donationClassById,
  formatINR,
  type DonationDrive,
} from "@/lib/donation-data";

/**
 * A dated donation drive as shown on the calendar — which dāna class it belongs
 * to, how far the collection has come, and a one-tap reminder / volunteer sign-up.
 */
export function DonationDriveCard({
  drive,
  showDate = false,
}: {
  drive: DonationDrive;
  showDate?: boolean;
}) {
  const cls = donationClassById(drive.classId);
  const { isSubscribed, toggleEvent } = useEventAlerts();
  const subscribed = isSubscribed(drive.id);
  const pct = Math.min(100, Math.round((drive.raised / drive.target) * 100));

  return (
    <div className="mt-3 rounded-2xl border border-primary/40 bg-card/80 p-4">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">
        Dāna drive · {cls.sanskrit}
      </p>
      {showDate && (
        <p className="mt-1 text-xs text-muted-foreground">{formatLongDate(drive.date)}</p>
      )}
      <p className="mt-1 font-display text-base font-semibold">{drive.title}</p>

      <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <Clock className="size-3.5 shrink-0" />{" "}
          <EventTime date={drive.date} time={drive.time} tz={drive.timezone} />
        </li>
        <li className="flex items-center gap-2">
          <MapPin className="size-3.5 shrink-0" /> {drive.venue}
        </li>
        <li className="flex items-center gap-2">
          <Users className="size-3.5 shrink-0" /> {drive.need}
        </li>
      </ul>

      <div className="mt-3">
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatINR(drive.raised)} of {formatINR(drive.target)} gathered · {pct}%
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          to="/donate"
          search={{ cause: drive.classId }}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <HandCoins className="size-4" />
          Contribute
        </Link>
        <button
          type="button"
          onClick={() => {
            void toggleEvent(drive.id, drive.title, drive.date, "drive");
            toast[subscribed ? "message" : "success"](
              subscribed ? "Reminder removed" : "You will be reminded",
              {
                description: subscribed
                  ? drive.title
                  : `${drive.title} · ${formatLongDate(drive.date)} at ${drive.time}`,
              },
            );
          }}
          className={
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors " +
            (subscribed
              ? "border-primary/50 text-primary"
              : "border-border text-foreground hover:border-primary/50")
          }
        >
          <BellRing className="size-4" />
          {subscribed ? "Reminder on" : drive.volunteers ? "Volunteer / remind me" : "Remind me"}
        </button>
      </div>
    </div>
  );
}
