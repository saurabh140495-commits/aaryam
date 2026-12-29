import { Globe2, Home, LocateFixed, MapPin } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUserLocation } from "@/lib/location";
import { usePreferences } from "@/lib/preferences";

/** Top-bar time zone chip: shows where Panchang times are calculated for. */
export function LocationChip() {
  const { location, locating, useCurrentLocation, clearTravel } = useUserLocation();
  const { home, resetOnboarding } = usePreferences();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 max-w-28 items-center gap-1 rounded-full border border-gold/50 px-2.5 text-xs font-semibold transition-colors hover:bg-accent"
        aria-label={`Time zone ${location.abbr}, ${location.label}`}
      >
        {location.source === "travel" ? (
          <LocateFixed className="size-3.5 shrink-0 text-primary" />
        ) : (
          <Globe2 className="size-3.5 shrink-0 text-primary" />
        )}
        <span className="truncate">{location.abbr}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-semibold">{location.label}</span>
          <span className="block text-xs text-muted-foreground">
            {location.timezone} · {location.abbr}
            {location.source === "device" && " · from your phone"}
            {location.source === "travel" && " · current location"}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            Sunrise, Muhurta and Kalam are calculated for this place. Foundation events show in
            your time.
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={locating}
          className="gap-2"
          onSelect={(e) => {
            e.preventDefault();
            useCurrentLocation()
              .then(() => toast.success("Using your current location"))
              .catch((err: Error) => toast.error(err.message));
          }}
        >
          <LocateFixed className="size-4" />
          {locating ? "Finding you…" : "Use my current location"}
        </DropdownMenuItem>
        {location.source === "travel" && (
          <DropdownMenuItem className="gap-2" onSelect={() => clearTravel()}>
            <Home className="size-4" />
            {home ? `Back to ${home.label}` : "Back to my phone's time zone"}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="gap-2" onSelect={() => resetOnboarding()}>
          <MapPin className="size-4" />
          {home ? "Change home city" : "Set my home city"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
