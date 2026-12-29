import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { App } from "@capacitor/app";
import { ageFromDob } from "@/lib/birthday";
import { API_URL, getMyAccount, saveMyProfile } from "@/lib/account.functions";

export type AppMode = "elder" | "youth";
export type Theme = "light" | "dark";
export type Gender = "male" | "female" | "other" | "prefer-not-say";

export type Demographics = {
  /** Precise date of birth, YYYY-MM-DD — powers age, mode and birthday wishes. */
  dob: string;
  gender: Gender;
  region: string;
  /** Home city coordinates + IANA zone for location-aware Panchang. */
  geo?: { lat: number; lng: number; timezone: string; label: string } | undefined;
};

export type Preferences = {
  ready: boolean;
  signedIn: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  phone: string | null;
  onboarded: boolean;
  mode: AppMode;
  theme: Theme;
  demographics: Demographics | null;
  home: { lat: number; lng: number; timezone: string; label: string } | null;
  isAdmin: boolean;
  birthdayMessage: string | null;
  hasAnyAdmin: boolean;
  setMode: (mode: AppMode) => void;
  toggleTheme: () => void;
  signOut: () => Promise<void>;
  completeOnboarding: (demographics: Demographics, name?: string, phone?: string) => Promise<void>;
  resetOnboarding: () => Promise<void>;
  /** Leave the retake flow without changing anything — restores the saved profile. */
  cancelOnboarding: () => Promise<void>;
  refresh: () => void;
};

const LOOK_KEY = "aaryam.look.v1";

/** Age → experience mapping: elders get the large-type, low-friction shell;
 * younger visitors get the detailed shell. */
export function modeForAge(age: number | null): AppMode {
  return age !== null && age >= 56 ? "elder" : "youth";
}

export const genderLabels: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  "prefer-not-say": "Prefer not to say",
};

export const regionOptions = [
  "North India",
  "South India",
  "West India",
  "East India",
  "Nepal",
  "Gulf / Middle East",
  "Europe",
  "North America",
  "Elsewhere",
];

// Keep one context instance across hot reloads so live edits do not orphan the provider.
const g = globalThis as { __aaryamPrefsCtx?: React.Context<Preferences | null> };
const PreferencesContext = (g.__aaryamPrefsCtx ??= createContext<Preferences | null>(null));

type Look = { mode: AppMode; theme: Theme };

function getStoredAuth(): { userId: string; email: string | null } | null {
  if (typeof window === "undefined") return null;
  try {
    // 1. Check if token was provided in URL hash (#token=...) or query (?token=...)
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(hash);
    const searchParams = new URLSearchParams(window.location.search);

    const urlToken =
      hashParams.get("token") ||
      hashParams.get("access_token") ||
      searchParams.get("token") ||
      searchParams.get("access_token");

    if (urlToken) {
      window.localStorage.setItem("aaryam_token", urlToken);

      const userId =
        hashParams.get("user_id") ||
        hashParams.get("userId") ||
        hashParams.get("id") ||
        searchParams.get("user_id") ||
        searchParams.get("userId") ||
        searchParams.get("id") ||
        window.localStorage.getItem("aaryam_user_id") ||
        "user";
      window.localStorage.setItem("aaryam_user_id", userId);

      const email =
        hashParams.get("email") ||
        hashParams.get("user_email") ||
        searchParams.get("email") ||
        searchParams.get("user_email") ||
        window.localStorage.getItem("aaryam_user_email") ||
        null;
      if (email) {
        window.localStorage.setItem("aaryam_user_email", email);
      }

      return { userId, email };
    }

    // 2. Otherwise read from localStorage
    const token = window.localStorage.getItem("aaryam_token");
    if (!token) return null;
    const userId = window.localStorage.getItem("aaryam_user_id") || "user";
    const email = window.localStorage.getItem("aaryam_user_email") || null;
    return { userId, email };
  } catch {
    return null;
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const initialAuth = getStoredAuth();
  const [session, setSession] = useState<{ userId: string; email: string | null } | null>(initialAuth);
  const [authReady, setAuthReady] = useState(initialAuth !== null);
  // Cached look so the shell doesn't flash before the profile arrives.
  const [look, setLook] = useState<Look>({ mode: "youth", theme: "light" });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOOK_KEY);
      if (raw) setLook({ ...look, ...(JSON.parse(raw) as Look) });
    } catch {
      /* first visit */
    }

    const stored = getStoredAuth();
    if (stored) {
      setSession(stored);
    } else {
      setSession(null);
    }
    setAuthReady(true);

    // Handle Capacitor deep links (e.g. com.amavaysa.com://auth/callback?token=... or #token=...)
    let appUrlListenerPromise: Promise<{ remove: () => void }> | null = null;
    if (Capacitor.isNativePlatform()) {
      const handledUrls = new Set<string>();
      const handleAppUrl = async (rawUrl: string) => {
        if (
          !rawUrl ||
          handledUrls.has(rawUrl) ||
          (!rawUrl.includes("auth/callback") && !rawUrl.includes("token="))
        ) {
          return;
        }
        handledUrls.add(rawUrl);

        try {
          await Browser.close().catch(() => {});
          const urlObj = new URL(
            rawUrl
              .replace("com.amavaysa.com://", "https://app/")
              .replace("com.amavaysa.com:/", "https://app/"),
          );
          const hash = urlObj.hash.startsWith("#") ? urlObj.hash.slice(1) : urlObj.hash;
          const hashParams = new URLSearchParams(hash);
          const searchParams = urlObj.searchParams;

          const token =
            hashParams.get("token") ||
            hashParams.get("access_token") ||
            searchParams.get("token") ||
            searchParams.get("access_token");

          if (!token) return;

          window.localStorage.setItem("aaryam_token", token);
          const userId =
            hashParams.get("user_id") ||
            hashParams.get("userId") ||
            hashParams.get("id") ||
            searchParams.get("user_id") ||
            searchParams.get("userId") ||
            searchParams.get("id") ||
            "user";
          window.localStorage.setItem("aaryam_user_id", userId);

          const email =
            hashParams.get("email") ||
            hashParams.get("user_email") ||
            searchParams.get("email") ||
            searchParams.get("user_email") ||
            null;
          if (email) {
            window.localStorage.setItem("aaryam_user_email", email);
          }

          setSession({ userId, email });
          setAuthReady(true);
          void queryClient.invalidateQueries({ queryKey: ["my-account"] });
          window.location.reload();
        } catch (err) {
          console.error("Failed to parse app deep link auth:", err);
        }
      };

      try {
        appUrlListenerPromise = App.addListener("appUrlOpen", async (event) => {
          await handleAppUrl(event.url);
        });
        appUrlListenerPromise.catch(() => {});
      } catch {
        // ignore if plugin not available
      }

      void App.getLaunchUrl()
        .then(async (launchUrl) => {
          if (launchUrl?.url) await handleAppUrl(launchUrl.url);
        })
        .catch((err) => {
          console.error("Failed to read app launch URL:", err);
        });
    }

    return () => {
      appUrlListenerPromise?.then((h) => h.remove()).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const account = useQuery({
    queryKey: ["my-account", session?.userId ?? "anon"],
    queryFn: () => getMyAccount(),
    enabled: !!session,
    retry: 1,
  });

  // Handle token revocation / 401
  useEffect(() => {
    if (account.isError) {
      const msg = account.error instanceof Error ? account.error.message : String(account.error);
      if (msg.includes("401") || msg.toLowerCase().includes("unauthorized") || msg.toLowerCase().includes("authentication required")) {
        try {
          window.localStorage.removeItem("aaryam_token");
          window.localStorage.removeItem("aaryam_user_id");
          window.localStorage.removeItem("aaryam_user_email");
        } catch {
          /* ignore */
        }
        setSession(null);
      }
    }
  }, [account.isError, account.error]);

  const rawAccount = account.data as any;
  const unpackedAccount = rawAccount?.data ?? rawAccount;
  const profile =
    unpackedAccount?.profile ??
    (unpackedAccount && typeof unpackedAccount === "object" && ("email" in unpackedAccount || "id" in unpackedAccount)
      ? unpackedAccount
      : null);
  const roles: string[] = unpackedAccount?.roles ?? [];

  useEffect(() => {
    if (profile?.id && session && (session.userId !== profile.id || (!session.email && profile.email))) {
      setSession({
        userId: profile.id,
        email: profile.email ?? session.email,
      });
    }
  }, [profile, session]);

  const mode: AppMode = (profile?.mode as AppMode) ?? look.mode;
  const theme: Theme = (profile?.theme as Theme) ?? look.theme;

  const persistLook = useCallback((next: Look) => {
    setLook(next);
    try {
      window.localStorage.setItem(LOOK_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("elder-mode", mode === "elder");
  }, [theme, mode]);

  const saveProfile = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!session) return;
      await saveMyProfile({ data: patch });
      await queryClient.invalidateQueries({ queryKey: ["my-account"] });
    },
    [session, queryClient],
  );

  const value = useMemo<Preferences>(() => {
    const home =
      profile?.latitude != null && profile?.longitude != null && profile?.timezone
        ? {
            lat: profile.latitude,
            lng: profile.longitude,
            timezone: profile.timezone,
            label: profile.place_label ?? profile.region ?? "",
          }
        : null;

    const demographics: Demographics | null = profile?.dob
      ? {
          dob: profile.dob,
          gender: (profile.gender as Gender) ?? "prefer-not-say",
          region: profile.region ?? "",
          geo: home ?? undefined,
        }
      : null;

    return {
      home,
      ready: authReady && (!session || !account.isLoading),
      signedIn: !!session,
      userId: session?.userId ?? null,
      email: profile?.email ?? session?.email ?? null,
      fullName: profile?.full_name ?? null,
      phone: profile?.phone ?? null,
      onboarded: profile?.onboarded === true || profile?.onboarded === 1 || Boolean(profile?.onboarded),
      mode,
      theme,
      demographics,
      isAdmin: roles.includes("admin"),
      birthdayMessage: profile?.birthday_message ?? null,
      hasAnyAdmin: unpackedAccount?.hasAnyAdmin ?? true,
      setMode: (next) => {
        persistLook({ mode: next, theme });
        void saveProfile({ mode: next });
      },
      toggleTheme: () => {
        const next: Theme = theme === "dark" ? "light" : "dark";
        persistLook({ mode, theme: next });
        void saveProfile({ theme: next });
      },
      signOut: async () => {
        try {
          const token = window.localStorage.getItem("aaryam_token");
          if (token) {
            void fetch(`${API_URL}/api/auth/logout`, {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
            }).catch(() => {});
          }
          window.localStorage.removeItem("aaryam_token");
          window.localStorage.removeItem("aaryam_user_id");
          window.localStorage.removeItem("aaryam_user_email");
        } catch {
          /* ignore */
        }
        await queryClient.cancelQueries();
        queryClient.clear();
        setSession(null);
      },
      completeOnboarding: async (d, name, phoneNumber) => {
        const nextMode = modeForAge(ageFromDob(d.dob));
        persistLook({ mode: nextMode, theme });
        await saveProfile({
          dob: d.dob,
          gender: d.gender,
          region: d.region,
          ...(d.geo
            ? {
                latitude: d.geo.lat,
                longitude: d.geo.lng,
                timezone: d.geo.timezone,
                place_label: d.geo.label,
              }
            : {}),
          onboarded: true,
          mode: nextMode,
          ...(name ? { full_name: name } : {}),
          ...(phoneNumber ? { phone: phoneNumber } : {}),
        });
      },
      resetOnboarding: async () => {
        await saveProfile({ onboarded: false });
      },
      cancelOnboarding: async () => {
        await saveProfile({ onboarded: true });
      },
      refresh: () => {
        void queryClient.invalidateQueries({ queryKey: ["my-account"] });
      },
    };
  }, [
    authReady,
    session,
    account.isLoading,
    profile,
    roles,
    unpackedAccount?.hasAnyAdmin,
    mode,
    theme,
    persistLook,
    saveProfile,
    queryClient,
  ]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}

/** Sign-ups and dāna history for the signed-in sādhaka. */
export function useMyAccount() {
  const { signedIn, userId } = usePreferences();
  return useQuery({
    queryKey: ["my-account", userId ?? "anon"],
    queryFn: () => getMyAccount(),
    enabled: signedIn,
  });
}
