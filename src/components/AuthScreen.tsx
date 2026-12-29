import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/aaryam-logo.png.asset.json";
import gurujiAsset from "@/assets/guruji.jpg.asset.json";

const API_URL =
  import.meta.env["VITE_API_URL"] ||
  "https://api.aaryam.app";

type User = {
  id?: string;
  email?: string;
  full_name?: string | null;
  phone?: string | null;
  dob?: string | null;
  gender?: string | null;
  region?: string | null;
  mode?: string | null;
  theme?: string | null;
  onboarded?: number | boolean;
};

type AuthPayload = {
  token?: string;
  access_token?: string;
  session?: {
    token?: string;
    access_token?: string;
  };
  user?: User;
  message?: string;
  error?: string;
  requiresEmailConfirmation?: boolean;
};

type AuthResponse = {
  success?: boolean;

  // Cloudflare API response
  data?: AuthPayload;

  // Also support an unwrapped response
  token?: string;
  access_token?: string;

  session?: {
    token?: string;
    access_token?: string;
  };

  user?: User;

  message?: string;
  error?: string;
  requiresEmailConfirmation?: boolean;
};

const GoogleMark = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 0 12 4.8Z"
    />
  </svg>
);

async function authRequest(
  path: string,
  body: Record<string, unknown>,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  let data: AuthResponse = {};

  try {
    data = (await response.json()) as AuthResponse;
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
        data.error ||
        `Authentication request failed (${response.status})`,
    );
  }

  return data;
}

/**
 * The Cloudflare API returns:
 *
 * {
 *   success: true,
 *   data: {
 *     user: {...},
 *     token: "...",
 *     access_token: "...",
 *     session: {...}
 *   }
 * }
 *
 * This helper supports both the wrapped response above
 * and an unwrapped response.
 */
function getAuthData(data: AuthResponse): AuthPayload {
  return data.data ?? data;
}

function getToken(data: AuthResponse): string | null {
  const authData = getAuthData(data);

  return (
    authData.token ||
    authData.access_token ||
    authData.session?.token ||
    authData.session?.access_token ||
    null
  );
}

function getUser(data: AuthResponse): User | undefined {
  const authData = getAuthData(data);

  return authData.user;
}

function saveAuthentication(data: AuthResponse, fallbackEmail?: string): boolean {
  const token = getToken(data);
  const user = getUser(data);

  if (!token) {
    return false;
  }

  localStorage.setItem(
    "aaryam_token",
    token,
  );

  if (user?.id) {
    localStorage.setItem(
      "aaryam_user_id",
      user.id,
    );
  }

  const email = user?.email || fallbackEmail;
  if (email) {
    localStorage.setItem(
      "aaryam_user_email",
      email,
    );
  }

  return true;
}

export function AuthScreen() {
  const [step, setStep] = useState<
    "signin" | "signup"
  >("signin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    null,
  );

  const [checkEmail, setCheckEmail] =
    useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let subPromise: Promise<{ remove: () => void }> | null = null;
    try {
      subPromise = Browser.addListener("browserFinished", () => {
        setBusy(false);
      });
      subPromise.catch(() => {});
    } catch {
      // ignore if plugin not available
    }
    return () => {
      subPromise?.then((h) => h.remove()).catch(() => {});
    };
  }, []);

  /**
   * Google OAuth sign-in.
   */
  const signInWithGoogle = async () => {
    setError(null);
    setBusy(true);

    try {
      const apiUrl =
        import.meta.env["VITE_API_URL"] ||
        "https://api.aaryam.app";

      const isNative = Capacitor.isNativePlatform();
      const browserAvailable = Capacitor.isPluginAvailable("Browser");

      if (isNative && browserAvailable) {
        try {
          const redirectUri = "com.amavaysa.com://auth/callback";
          const googleAuthUrl = `${apiUrl}/api/auth/google?redirect_uri=${encodeURIComponent(
            redirectUri,
          )}&prompt=select_account`;
          await Browser.open({ url: googleAuthUrl });
          return;
        } catch (pluginErr) {
          console.warn("Capacitor Browser plugin failed, falling back to in-app OAuth:", pluginErr);
        }
      }

      // In-app web shell fallback: Google OAuth inside WebView
      const redirectUri = `${window.location.origin}/auth/callback`;
      const googleAuthUrl = `${apiUrl}/api/auth/google?redirect_uri=${encodeURIComponent(
        redirectUri,
      )}&prompt=select_account`;
      window.location.href = googleAuthUrl;
    } catch (e) {
      console.error("Google sign-in error:", e);

      setError(
        e instanceof Error
          ? e.message
          : "Failed to initiate Google sign-in. Please try again.",
      );

      setBusy(false);
    }
  };


  /**
   * Login/signup using the Cloudflare Worker.
   *
   * Signup:
   * POST /api/auth/signup
   *
   * Login:
   * POST /api/auth/login
   */
  const submit = async () => {
    setError(null);

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!normalizedEmail.includes("@")) {
      setError(
        "Enter a valid email address.",
      );
      return;
    }

    // Worker requires minimum 8 characters.
    if (password.length < 8) {
      setError(
        "Enter a password of at least 8 characters.",
      );
      return;
    }

    if (
      step === "signup" &&
      !name.trim()
    ) {
      setError(
        "Please enter your name.",
      );
      return;
    }

    setBusy(true);

    try {
      /*
       * SIGNUP
       */
      if (step === "signup") {
        const data = await authRequest(
          "/api/auth/signup",
          {
            email: normalizedEmail,
            password,
            full_name: name.trim(),
          },
        );

        console.log(
          "Signup API response:",
          data,
        );

        /*
         * Save token + user ID.
         */
         const authenticated =
           saveAuthentication(data, normalizedEmail);

        if (authenticated) {
          window.location.reload();
          return;
        }

        /*
         * Email confirmation support,
         * if enabled later.
         */
        const authData =
          getAuthData(data);

        if (
          authData.requiresEmailConfirmation
        ) {
          setCheckEmail(true);
          return;
        }

        console.error(
          "Signup response did not contain token:",
          data,
        );

        throw new Error(
          authData.message ||
            data.message ||
            "Account was created, but no authentication session was returned.",
        );
      }

      /*
       * LOGIN
       */
      const data = await authRequest(
        "/api/auth/login",
        {
          email: normalizedEmail,
          password,
        },
      );

      console.log(
        "Login API response:",
        data,
      );

      /*
       * Save token + user ID.
       */
      const authenticated =
        saveAuthentication(data, normalizedEmail);

      if (!authenticated) {
        console.error(
          "Login response did not contain token:",
          data,
        );

        throw new Error(
          "Login succeeded but the server did not return an authentication token.",
        );
      }

      /*
       * Authentication is now stored.
       */
      window.location.reload();
    } catch (e) {
      console.error(
        "Authentication error:",
        e,
      );

      setError(
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
      {/* Guruji darshan backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src={gurujiAsset.url}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-110 object-cover opacity-70 blur-md"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.245_0.012_285/0.62)] via-[oklch(0.245_0.012_285/0.78)] to-[oklch(0.2_0.012_285/0.97)]" />

        <div className="surface-ember absolute inset-x-0 top-0 h-1 opacity-80" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-md flex-col justify-end gap-6 px-5 pt-14 pb-10">
        <header className="text-center">
          <div className="relative mx-auto h-36 w-36">
            <div className="surface-ember absolute -inset-1 rounded-full opacity-70 blur-md" />

            <img
              src={gurujiAsset.url}
              alt="Gurudev offering blessings"
              className="relative h-36 w-36 rounded-full border-2 border-gold/70 object-cover object-[50%_22%] shadow-lift"
            />
          </div>

          <span className="mx-auto mt-5 inline-flex items-center rounded-2xl border border-gold/30 bg-[oklch(0.22_0.01_285/0.55)] px-5 py-4 shadow-lift backdrop-blur-sm">
            <img
              src={logoAsset.url}
              alt="Aaryam Foundation logo"
              className="h-10 w-auto"
              width={218}
              height={57}
            />
          </span>

          <p className="sanskrit mt-4 text-sm tracking-[0.3em] text-gold uppercase">
            Sanātana Sādhanā
          </p>

          <h1 className="font-display mt-2 text-3xl leading-tight font-semibold text-[oklch(0.98_0.01_85)]">
            Begin your journey with Gurudev
          </h1>

          <p className="mt-3 text-sm text-[oklch(0.9_0.01_85/0.82)]">
            Panchang, rituals, chants and seva —
            shaped around you. Your sādhanā,
            sign-ups and dāna history stay with
            your account.
          </p>
        </header>

        <div className="rounded-3xl border border-[oklch(0.98_0.01_85/0.16)] bg-[oklch(0.24_0.012_285/0.72)] p-5 shadow-lift backdrop-blur-xl">
          {checkEmail ? (
            <section className="space-y-3 text-center">
              <h2 className="font-display text-xl font-semibold text-[oklch(0.98_0.01_85)]">
                Check your email
              </h2>

              <p className="text-sm text-[oklch(0.9_0.01_85/0.82)]">
                We sent a confirmation link to{" "}
                {email}. Open it to activate
                your account, then sign in here.
              </p>

              <Button
                size="lg"
                className="h-12 w-full"
                onClick={() => {
                  setCheckEmail(false);
                  setStep("signin");
                }}
              >
                Back to sign in
              </Button>
            </section>
          ) : (
            <section className="space-y-4">
              <div className="grid gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={signInWithGoogle}
                  className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[oklch(0.99_0.005_90)] text-base font-semibold text-[oklch(0.245_0.012_285)] transition-transform active:scale-[0.99] disabled:opacity-60"
                >
                  <GoogleMark />
                  {busy ? "Connecting to Google…" : "Continue with Google"}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-[oklch(0.98_0.01_85/0.18)]" />

                <span className="text-xs tracking-widest text-[oklch(0.9_0.01_85/0.6)] uppercase">
                  or use email
                </span>

                <span className="h-px flex-1 bg-[oklch(0.98_0.01_85/0.18)]" />
              </div>

              {step === "signup" && (
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-[oklch(0.95_0.01_85)]"
                  >
                    Your name
                  </label>

                  <input
                    id="name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError(null);
                    }}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-[oklch(0.98_0.01_85/0.2)] bg-[oklch(0.2_0.01_285/0.7)] px-4 py-3 text-base text-[oklch(0.98_0.01_85)] outline-none focus:border-gold"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[oklch(0.95_0.01_85)]"
                >
                  Email
                </label>

                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value.trim());
                    setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[oklch(0.98_0.01_85/0.2)] bg-[oklch(0.2_0.01_285/0.7)] px-4 py-3 text-base text-[oklch(0.98_0.01_85)] outline-none focus:border-gold"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[oklch(0.95_0.01_85)]"
                >
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete={
                    step === "signup"
                      ? "new-password"
                      : "current-password"
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-[oklch(0.98_0.01_85/0.2)] bg-[oklch(0.2_0.01_285/0.7)] px-4 py-3 text-base text-[oklch(0.98_0.01_85)] outline-none focus:border-gold"
                />
              </div>

              {error && (
                <p className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <Button
                size="lg"
                className="h-14 w-full text-base"
                disabled={busy}
                onClick={submit}
              >
                {busy
                  ? "Please wait…"
                  : step === "signup"
                    ? "Create my account"
                    : "Sign in"}
              </Button>

              <p className="text-center text-sm text-[oklch(0.9_0.01_85/0.8)]">
                {step === "signup"
                  ? "Already with us?"
                  : "New to the Foundation?"}{" "}
                <button
                  type="button"
                  className="font-semibold text-gold underline"
                  onClick={() => {
                    setStep(
                      step === "signup"
                        ? "signin"
                        : "signup",
                    );
                    setError(null);
                  }}
                >
                  {step === "signup"
                    ? "Sign in"
                    : "Create an account"}
                </button>
              </p>
            </section>
          )}
        </div>

        <ul className="grid grid-cols-3 gap-2 text-center text-[11px] text-[oklch(0.9_0.01_85/0.75)]">
          {[
            "Daily Panchang",
            "Guided rituals",
            "Live satsang",
          ].map((item) => (
            <li
              key={item}
              className="rounded-xl border border-[oklch(0.98_0.01_85/0.14)] bg-[oklch(0.24_0.012_285/0.5)] px-2 py-2 backdrop-blur-sm"
            >
              {item}
            </li>
          ))}
        </ul>

        <p className="text-center text-xs text-[oklch(0.9_0.01_85/0.6)]">
          By continuing you agree to receive
          sadhana reminders from the Aaryam
          Foundation.
        </p>
      </div>
    </div>
  );
}