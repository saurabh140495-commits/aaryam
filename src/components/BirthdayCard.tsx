import { Cake, Gift, Clock, Sparkles } from "lucide-react";
import {
  ageFromDob,
  birthdayGuidance,
  daysUntilBirthday,
  formatDob,
} from "@/lib/birthday";

export function BirthdayCard({ dob }: { dob: string }) {
  const age = ageFromDob(dob);
  const days = daysUntilBirthday(dob);
  const today = days === 0;
  const guidance = birthdayGuidance(age);

  return (
    <section className="overflow-hidden rounded-3xl border border-gold/50 bg-card shadow-soft">
      <header
        className={
          today
            ? "surface-dawn flex items-center gap-3 border-b border-gold/40 px-5 py-4"
            : "flex items-center gap-3 border-b border-border px-5 py-4"
        }
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold/50 bg-card">
          <Cake className="size-5 text-primary" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {today ? "Janma-dina — today is your birthday" : "Your Janma-dina"}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {formatDob(dob)}
            {age !== null ? ` · ${age} years` : null}
            {!today && days !== null ? ` · in ${days} day${days === 1 ? "" : "s"}` : null}
          </p>
        </div>
      </header>

      <div className="space-y-4 px-5 py-4">
        {today && (
          <p className="rounded-2xl border border-gold/40 bg-accent/40 px-4 py-3 text-sm">
            <span className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-widest text-gold uppercase">
              <Gift className="size-3.5" /> Message from the Foundation
            </span>
            {guidance.adminMessage}
          </p>
        )}

        <div>
          <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            <Sparkles className="size-3.5" /> Why the day is special
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{guidance.specialty}</p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Recommended ritual
          </p>
          <p className="mt-1 text-base font-semibold">{guidance.ritual}</p>
          <ol className="mt-2 space-y-2">
            {guidance.steps.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span className="text-muted-foreground">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            <Clock className="size-3.5" /> Timings
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{guidance.timings}</p>
        </div>

        <p className="text-xs text-muted-foreground">
          {today
            ? "A birthday greeting has been sent to your registered number."
            : "You will be notified on the morning of your Janma-dina with this ritual and a personal blessing."}
        </p>
      </div>
    </section>
  );
}
