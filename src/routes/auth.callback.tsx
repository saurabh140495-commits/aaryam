import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const { refresh } = usePreferences();

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const hash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hash);
      const searchParams = new URLSearchParams(window.location.search);

      const token =
        hashParams.get("token") ||
        hashParams.get("access_token") ||
        searchParams.get("token") ||
        searchParams.get("access_token");

      if (token) {
        window.localStorage.setItem("aaryam_token", token);

        const userId =
          hashParams.get("user_id") ||
          hashParams.get("userId") ||
          hashParams.get("id") ||
          searchParams.get("user_id") ||
          searchParams.get("userId") ||
          searchParams.get("id");
        if (userId) {
          window.localStorage.setItem("aaryam_user_id", userId);
        }

        const email =
          hashParams.get("email") ||
          hashParams.get("user_email") ||
          searchParams.get("email") ||
          searchParams.get("user_email");
        if (email) {
          window.localStorage.setItem("aaryam_user_email", email);
        }

        refresh();
      }
    } catch (e) {
      console.error("Failed to parse callback token:", e);
    }

    if (Capacitor.isNativePlatform()) {
      void Browser.close().catch(() => {});
    }

    // Redirect to home page with active session
    const timer = setTimeout(() => {
      window.location.replace("/");
    }, 150);

    return () => clearTimeout(timer);
  }, [refresh]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-3 border-primary border-t-transparent" />
      <p className="font-display text-lg font-semibold text-foreground">
        Completing Google sign-in…
      </p>
      <p className="text-sm text-muted-foreground">
        Taking you to the home page…
      </p>
    </div>
  );
}
