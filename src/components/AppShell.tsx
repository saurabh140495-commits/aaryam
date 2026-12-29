import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  Flame,
  HandCoins,
  Home,
  LogOut,
  Mic2,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";

import type { ReactNode } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { OnboardingSheet } from "@/components/OnboardingSheet";
import { LocationChip } from "@/components/LocationChip";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePreferences } from "@/lib/preferences";
import logoAsset from "@/assets/aaryam-logo.png.asset.json";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/rituals", label: "Rituals", icon: Flame },
  { to: "/practice", label: "Practice", icon: Mic2 },
  { to: "/donate", label: "Dāna", icon: HandCoins },
  { to: "/admin", label: "Admin", icon: ShieldCheck },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const {
    ready,
    signedIn,
    phone,
    onboarded,
    mode,
    theme,
    setMode,
    toggleTheme,
    resetOnboarding,
    cancelOnboarding,
    signOut,
    isAdmin,
    demographics,
  } = usePreferences();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Let callback route process the OAuth tokens without intercepting with AuthScreen
  if (pathname.includes("/auth/callback")) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!signedIn) return <AuthScreen />;
  // A saved dob means this is a retake, not a first visit — offer a way back out.
  if (!onboarded)
    return <OnboardingSheet onCancel={demographics?.dob ? cancelOnboarding : undefined} />;


  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <span className="surface-plate flex shrink-0 items-center rounded-xl px-2.5 py-1.5 shadow-soft">
              <img
                src={logoAsset.url}
                alt="Aaryam Foundation logo"
                className="h-5 w-auto"
                width={218}
                height={57}
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-base leading-tight font-semibold">
                Aaryam Foundation
              </span>
              <span className="block truncate text-[0.7rem] text-muted-foreground">
                {mode === "elder" ? "Simple Elder Mode" : "Detailed Youth Mode"}
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <LocationChip />
            <button
              type="button"
              onClick={() => setMode(mode === "elder" ? "youth" : "elder")}
              className="rounded-full border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
              aria-label="Switch reading mode"
            >
              {mode === "elder" ? "Aa" : "aa"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-9 place-items-center rounded-full border border-border transition-colors hover:bg-accent"
              aria-label="Toggle dark mode"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger
                className="grid size-9 place-items-center rounded-full border border-border transition-colors hover:bg-accent"
                aria-label="Profile menu"
              >
                <UserRound className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{phone ? `+91 ${phone}` : "Sādhaka"}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2">
                    <UserRound className="size-4" />
                    Profile & preferences
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => resetOnboarding()} className="gap-2">
                  <Sparkles className="size-4" />
                  First-time setup
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => signOut()} className="gap-2">
                  <LogOut className="size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>

            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-5">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto flex w-full max-w-2xl items-stretch justify-around px-2">
          {tabs.filter((t) => t.to !== "/admin" || isAdmin).map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <li key={to} className="shrink-0">
                <Link
                  to={to}
                  className={
                    "flex min-w-14 flex-col items-center gap-1 rounded-xl px-3 py-2.5 text-[0.65rem] font-medium transition-colors " +
                    (active ? "text-primary" : "text-muted-foreground")
                  }
                >
                  <Icon className={active ? "size-5" : "size-5 opacity-80"} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
