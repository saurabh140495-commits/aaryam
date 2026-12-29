<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Sky-based Panchang times (sunrise, kalams, muhurtas, tithi/nakshatra of the day) are computed client-side per user location in `src/lib/astro.ts` (Lahiri); DB Panchang rows only supply messages/fallbacks. Why: muhurtas depend on local sunrise, not a timezone shift.
- Foundation events store a venue-clock time plus an IANA `timezone` (default Asia/Kolkata) and render via `EventTime` in the user's zone. Why: they are single-instant events.
- User location resolves travel GPS override → profile home city → device time zone reference city (`src/lib/location.tsx`). Why: global audience with sensible defaults.
- Chant feedback scores are computed deterministically in the browser (`src/lib/chant-analysis.ts`, `chant-prosody.ts`, `chant-scoring.ts`); AI only transcribes and writes coaching from the structured errors and never sets scores. Why: repeatable, explainable scores.
- Chant recordings are never stored; only scores, errors and tips go to `practice_sessions`. Why: privacy.
- Chant AI calls (transcription, coaching) go through `src/lib/ai-provider.server.ts`, which picks Cloudflare AI Gateway, Lovable AI or off from the admin-edited `ai_settings` row. Why: the owner controls cost and can route to self-hosted models.
- Cloudflare credentials edited in Admin are AES-GCM encrypted (key: AI_CREDENTIALS_KEY secret) in `ai_credentials` (service role only), are write-only from the browser, and override env secrets (`src/lib/ai-credentials.server.ts`). Why: admins rotate keys without code access, values never leave the server.
