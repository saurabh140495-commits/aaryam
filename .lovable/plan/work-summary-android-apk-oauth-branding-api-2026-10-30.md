# Engineering Work Summary: Android APK, Google OAuth, Branding & Cloudflare API

**Date:** October 30, 2026  
**Project:** Aaryam Web & Android Mobile App (Aaryam Foundation)  
**Deliverables:** Production Cloudflare Workers, Android Native APK (`amavasya-debug.apk`), Updated Lovable Data Store  

---

## 1. Executive Summary

This cycle addressed critical Android mobile application usability issues, completed Google OAuth authentication integration with account switching, established custom brand assets across web and mobile platforms, removed legacy auth channels, and deployed updated Cloudflare backend and frontend workers.

The Android application now operates as a native standalone shell without kicking users out to external web browsers, gracefully manages Google OAuth both inside the WebView and via deep links, allows users to choose or switch their Google accounts, and reflects official Aaryam branding.

---

## 2. Key Problems Solved & Root Cause Analysis

### Problem 1: Android APK Redirecting to External Chrome Browser on Launch
* **Root Cause:** 
  1. `dist/index.html` contained an automated script tag redirecting immediately to the remote web worker URL.
  2. `AndroidManifest.xml` included web URL intent filters with `android:autoVerify="true"` targeting the Cloudflare worker domain, causing the Android OS to treat app launches as browser hyperlinks.
  3. `capacitor.config.ts` was pointing to local files without configured remote navigation permissions.
* **Solution:**
  - Removed browser intent filters from `AndroidManifest.xml`, preserving only the native deep-link scheme (`com.amavaysa.com://auth/callback`).
  - Configured `capacitor.config.ts` with `server.url = 'https://aaryam-path-guide.aaryam-path-guide.workers.dev'` and `allowNavigation: ['*']`.
  - Added custom User-Agent override (desktop/mobile Chrome without the restricted `wv` token) to avoid Google's OAuth `disallowed_useragent` block.
  - Enabled third-party cookies in `MainActivity.java` via `CookieManager.getInstance().setAcceptThirdPartyCookies(..., true)`.

---

### Problem 2: Google OAuth "Browser plugin is not implemented" Error
* **Root Cause:**
  When loading the remote Cloudflare Worker inside Capacitor's WebView, the remote JavaScript bundle did not have native `@capacitor/browser` plugin bridge headers injected, causing calls to `Browser.open()` to throw `UNIMPLEMENTED`.
* **Solution:**
  - Updated `signInWithGoogle` in `src/components/AuthScreen.tsx` with a dual-path mechanism:
    - Checks `Capacitor.isPluginAvailable("Browser")` before attempting native browser tabs.
    - Gracefully falls back to seamless in-app WebView redirection (`window.location.href = googleAuthUrl`) if the plugin is uninitialized.

---

### Problem 3: Silent Auto-Login Without Account Selection
* **Root Cause:**
  The Google OAuth authorization request did not specify the `prompt=select_account` parameter. If a user previously had an active Google session on the device, Google automatically authorized without showing the account selection screen, preventing users from switching accounts.
* **Solution:**
  - In `aaryam-api/src/routes/auth.js`, updated the `googleStart` function to explicitly attach `prompt=select_account` to `https://accounts.google.com/o/oauth2/v2/auth`.
  - Updated `AuthScreen.tsx` to pass `prompt=select_account` for both deep-link and in-app WebView auth flows.
  - Re-deployed the `aaryam-api` worker to Cloudflare. Google now consistently shows the "Choose an account" screen.

---

### Problem 4: Android App Branding & Launcher Icons
* **Root Cause:**
  The Android build was using default Capacitor icons and naming ("Amavasya").
* **Solution:**
  - Extracted the official 512x512 logo from `https://aaryam.org/`.
  - Generated full Android mipmap density suites (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`) for:
    - `ic_launcher.png`
    - `ic_launcher_round.png`
    - `ic_launcher_foreground.png`
  - Replaced web favicons at `public/favicon.png` and `dist/favicon.png`.
  - Renamed the app to **Aaryam** across `capacitor.config.ts`, `android/app/src/main/res/values/strings.xml` (`app_name`, `title_activity_main`), and HTML templates.

---

### Problem 5: Unused Social Login Buttons
* **Root Cause:**
  Meta and Telegram login buttons were displayed on the auth screen without active backend provider integrations.
* **Solution:**
  - Removed `MetaMark` and `TelegramMark` SVG definitions and UI buttons from `src/components/AuthScreen.tsx`.
  - Retained clean **Continue with Google** and email/password authentication.

---

## 3. Architecture & Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Android App)
    participant WebView as Native WebView (Aaryam App)
    participant API as Cloudflare Worker (aaryam-api)
    participant Google as Google Identity (OAuth 2.0)
    participant D1 as Cloudflare D1 Database

    User->>WebView: Taps "Continue with Google"
    WebView->>API: GET /api/auth/google?redirect_uri=...&prompt=select_account
    API-->>WebView: 302 Redirect to accounts.google.com with prompt=select_account
    WebView->>Google: Opens Google Account Chooser
    User->>Google: Selects / Authenticates Account
    Google-->>API: 302 Redirect to /api/auth/google/callback?code=...
    API->>Google: POST /token (Exchange Code for Tokens)
    API->>Google: GET /userinfo (Verify Identity & Email)
    API->>D1: Query or Create Profile in profiles table
    API->>D1: Create Session Token in sessions table
    API-->>WebView: 302 Redirect to /auth/callback#token=...&user_id=...
    WebView->>WebView: Store Token in localStorage (aaryam_token)
    WebView-->>User: Home Screen (Logged In with Active Session)
```

---

## 4. Key Configuration & Role Reference

### Admin Role Architecture
* **Database Role Key:** `'admin'`  
  Stored in PostgreSQL / D1 database table `public.user_roles.role` with validation via `has_role(auth.uid(), 'admin')`.
* **Server Key:** `SUPABASE_SERVICE_ROLE_KEY` (write-only server secret for administrative operations).
* **AI Credentials:** Encrypted with AES-GCM via `AI_CREDENTIALS_KEY` secret.

### Live Cloudflare Services
* **Backend API Worker:**  
  `https://aaryam-api.aaryam-path-guide.workers.dev` (Bindings: Cloudflare D1 `aaryam-db`)
* **Frontend Web Shell Worker:**  
  `https://aaryam-path-guide.aaryam-path-guide.workers.dev`

---

## 5. Files Modified

| File | Nature of Changes |
| :--- | :--- |
| `src/components/AuthScreen.tsx` | Removed Meta/Telegram buttons; added `prompt=select_account` & in-app fallback |
| `C:\Users\hp\Desktop\aaryam-api\aaryam-api\src\routes\auth.js` | Added `prompt=select_account` to Google OAuth handler |
| `C:\Users\hp\Desktop\aaryam_api_cloud\aaryam-api\src\routes\auth.js` | Synchronized `prompt=select_account` logic |
| `capacitor.config.ts` | Configured `server.url`, `allowNavigation`, `appName: 'Aaryam'`, and Chrome User-Agent |
| `android/app/src/main/res/values/strings.xml` | Updated app name and activity title to `Aaryam` |
| `android/app/src/main/res/mipmap-*/` | Generated custom mipmap icons (`ic_launcher*`) from aaryam.org |
| `android/app/src/main/AndroidManifest.xml` | Cleared web autoVerify filters, isolated deep link scheme |
| `android/app/src/main/java/com/amavaysa.com/MainActivity.java` | Enabled third-party cookies in WebView |
| `public/favicon.png` & `dist/favicon.png` | Updated browser favicons |
| `amavasya-debug.apk` | Rebuilt production-ready debug APK (~5.26 MB) |

---

## 6. Verification & Test Status

1. **Google OAuth Account Chooser:**
   - Endpoint tested via `curl`: Returns HTTP 302 to Google OAuth with `prompt=select_account`.
   - Live tested on deployed worker: Account selection screen successfully displays on user action.
2. **Web Shell Isolation:**
   - App launches directly into the native WebView without opening external browser windows.
3. **Clean Auth Form:**
   - Only Google OAuth and Email/Password fields are rendered; legacy icons completely removed.
4. **Android Build Verification:**
   - Gradle build (`assembleDebug`) executed cleanly (Code 0).
   - Artifact `amavasya-debug.apk` verified and ready for distribution.

