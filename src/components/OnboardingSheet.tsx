import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ageFromDob } from "@/lib/birthday";
import {
  genderLabels,
  modeForAge,
  usePreferences,
  type Gender,
} from "@/lib/preferences";
import { LocationPicker, formatLocation } from "@/components/LocationPicker";
import logoAsset from "@/assets/aaryam-logo.png.asset.json";

const genders = Object.keys(genderLabels) as Gender[];
const todayIso = new Date().toISOString().slice(0, 10);

export function OnboardingSheet({ onCancel }: { onCancel?: (() => void) | undefined }) {
  const { completeOnboarding, demographics: saved } = usePreferences();
  // Retake: start from the saved answers so the sādhaka only edits what changed.
  const [dob, setDob] = useState(saved?.dob ?? "");
  const [gender, setGender] = useState<Gender | null>(saved?.gender ?? null);
  const [region, setRegion] = useState<string | null>(saved?.region || null);
  const [geo, setGeo] = useState<
    { lat: number; lng: number; timezone: string; label: string } | undefined
  >(saved?.geo);

  const age = dob ? ageFromDob(dob) : null;
  const dobValid = Boolean(dob) && age !== null && dob <= todayIso;
  const canSubmit = dobValid && gender && region;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto surface-dawn">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col gap-6 px-5 py-10">
        <header className="text-center">
          <span className="surface-plate mx-auto inline-flex items-center rounded-2xl px-4 py-3 shadow-soft">
            <img
              src={logoAsset.url}
              alt="Aaryam Foundation logo"
              className="h-9 w-auto"
              width={218}
              height={57}
            />
          </span>
          <h1 className="mt-3 text-2xl font-semibold">Aaryam Foundation</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Three quick answers and we will shape the app around you — the text size, the depth of
            detail, and the Panchang for your region.
          </p>
        </header>

        <Section title="Your date of birth">
          <Input
            type="date"
            value={dob}
            max={todayIso}
            min="1900-01-01"
            onChange={(e) => setDob(e.target.value)}
            aria-label="Date of birth"
            className="h-14 text-base"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {dob && !dobValid
              ? "Please enter a valid date of birth."
              : age !== null
                ? `${age} years — we will also greet you on your Janma-dina with a ritual and a blessing.`
                : "Used for your precise age and for Janma-dina (birthday) rituals and greetings."}
          </p>
        </Section>

        <Section title="You are">
          <div className="grid grid-cols-2 gap-2">
            {genders.map((g) => (
              <Choice
                key={g}
                label={genderLabels[g]}
                selected={gender === g}
                onClick={() => setGender(g)}
              />
            ))}
          </div>
        </Section>

        <Section title="Where you observe from">
          <LocationPicker
            initialRegion={saved?.region}
            onChange={(l) => {
              setRegion(l ? formatLocation(l) : null);
              setGeo(
                l
                  ? {
                      lat: l.lat,
                      lng: l.lng,
                      timezone: l.timezone,
                      label: l.city || l.state || l.country,
                    }
                  : undefined,
              );
            }}
          />
        </Section>

        {dobValid && (
          <p className="rounded-xl border border-border bg-card/70 px-4 py-3 text-sm text-muted-foreground">
            We will start you in{" "}
            <span className="font-semibold text-foreground">
              {modeForAge(age) === "elder" ? "Simple Elder Mode" : "Detailed Youth Mode"}
            </span>
            . You can switch any time from the top bar.
          </p>
        )}

        <Button
          size="lg"
          className="h-14 w-full text-base"
          disabled={!canSubmit}
          onClick={() =>
            canSubmit && completeOnboarding({ dob, gender: gender!, region: region!, geo })
          }
        >
          Enter the app
        </Button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mx-auto block text-sm font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Changed your mind? Cancel and keep your current profile
          </button>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={
        selected
          ? "rounded-xl border border-primary bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-soft"
          : "rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground transition-colors hover:border-primary/50"
      }
    >
      {label}
    </button>
  );
}
