import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import { BirthdayCard } from "@/components/BirthdayCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ageFromDob, formatDob } from "@/lib/birthday";
import { genderLabels, modeForAge, usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile · Aaryam Foundation" },
      {
        name: "description",
        content:
          "Review how the app is adapted to you — date of birth, Janma-dina rituals, reading mode, theme and regional Panchang preferences.",
      },
      { property: "og:title", content: "Your Profile · Aaryam Foundation" },
      {
        property: "og:description",
        content: "Date of birth, Janma-dina blessings, reading mode and regional Panchang.",
      },
    ],
  }),
  component: ProfilePage,
});

const todayIso = new Date().toISOString().slice(0, 10);

function ProfilePage() {
  const { mode, theme, demographics, setMode, toggleTheme, resetOnboarding, completeOnboarding } =
    usePreferences();
  const [editing, setEditing] = useState(false);
  const [dob, setDob] = useState(demographics?.dob ?? "");

  const age = demographics?.dob ? ageFromDob(demographics.dob) : null;
  const dobValid = Boolean(dob) && ageFromDob(dob) !== null && dob <= todayIso;

  const saveDob = () => {
    if (!dobValid || !demographics) return;
    completeOnboarding({ ...demographics, dob });
    setEditing(false);
    toast.success("Date of birth saved", {
      description: `Janma-dina greetings and rituals are now set for ${formatDob(dob)}.`,
    });
  };

  return (
    <div className="space-y-5">
      <header className="surface-dawn rounded-3xl border border-border p-5 text-center shadow-soft">
        <span className="mx-auto grid size-14 place-items-center rounded-full border border-gold/50 bg-card">
          <UserRound className="size-6 text-primary" />
        </span>
        <h1 className="mt-3 text-xl font-semibold">Sādhaka</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {demographics
            ? `${age !== null ? `${age} years` : "Age unknown"} · ${genderLabels[demographics.gender]} · ${demographics.region}`
            : "Preferences not captured yet"}
        </p>
      </header>

      {demographics?.dob && <BirthdayCard dob={demographics.dob} />}

      <section className="divide-y divide-border rounded-3xl border border-border bg-card shadow-soft">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">Date of birth</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {demographics?.dob ? formatDob(demographics.dob) : "Not captured yet"}
              </p>
            </div>
            {demographics && (
              <button
                type="button"
                onClick={() => {
                  setDob(demographics.dob ?? "");
                  setEditing((v) => !v);
                }}
                className="ml-auto shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
              >
                {editing ? "Cancel" : "Edit"}
              </button>
            )}
          </div>

          {editing && (
            <div className="mt-3 space-y-2">
              <Input
                type="date"
                value={dob}
                max={todayIso}
                min="1900-01-01"
                aria-label="Date of birth"
                onChange={(e) => setDob(e.target.value)}
                className="h-12 text-base"
              />
              <p className="text-xs text-muted-foreground">
                Your precise age sets the reading mode
                {dobValid
                  ? ` (${modeForAge(ageFromDob(dob)) === "elder" ? "Simple Elder Mode" : "Detailed Youth Mode"})`
                  : ""}{" "}
                and enables Janma-dina notifications and rituals.
              </p>
              <Button className="h-11 w-full" disabled={!dobValid} onClick={saveDob}>
                Save date of birth
              </Button>
            </div>
          )}
        </div>

        <Row
          label="Reading mode"
          value={mode === "elder" ? "Simple Elder Mode" : "Detailed Youth Mode"}
          action="Switch"
          onAction={() => setMode(mode === "elder" ? "youth" : "elder")}
        />
        <Row
          label="Appearance"
          value={theme === "dark" ? "Dark" : "Light"}
          action="Toggle"
          onAction={toggleTheme}
        />
        <Row
          label="Personal profile"
          value="Date of birth, gender and Panchang region"
          action="Retake"
          onAction={resetOnboarding}
        />
      </section>
    </div>
  );
}

function Row({
  label,
  value,
  action,
  onAction,
}: {
  label: string;
  value: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{value}</p>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="ml-auto shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
      >
        {action}
      </button>
    </div>
  );
}
