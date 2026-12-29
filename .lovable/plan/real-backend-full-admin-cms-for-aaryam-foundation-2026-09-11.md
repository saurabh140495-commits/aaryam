# Real backend + full admin CMS for Aaryam Foundation

Everything the app shows today is hard-coded in the app itself. This turns it into a real
system: accounts, saved data, and a content desk where the Foundation team edits every
screen without a developer.

## What changes for visitors

- **Accounts that stick.** Sign in with email + password or Google. Profile, date of birth,
  mode (Elder/Youth), theme and phone number are saved to your account and follow you to any
  device. Sign-in stays on the Gurudev landing page as it looks now.
- **Panchang, festivals, rituals, chants** are read from the Foundation's own records instead
  of being baked in, so an edit in the content desk shows up immediately.
- **Event and drive sign-ups** are recorded against your account — the team can see who is
  attending, and you see your own list on your profile.
- **Donations** move to real money via UPI: each donation class shows the Foundation's UPI QR
  and ID, you enter the amount and confirm, and the app records the pledge with your UPI
  reference number for the team to verify and receipt. Card gateways can be added later
  without changing this flow.
- **Birthday blessings** come from real records, so the team can add a personal message.

## What the Foundation team gets (Admin CMS at /admin)

A locked desk, visible only to admin accounts:

- **Panchang days** — add/edit a day: tithi, nakshatra, yoga, karana, sunrise/sunset,
  muhurta windows, Gurudev's message. Publish or keep as draft.
- **Festivals & calendar** — festival entries with dates, significance, and the linked
  Foundation activity (venue, timings, seva, live-stream link, sign-up capacity).
- **Rituals** — steps, samagri list, timings, dos & don'ts, audio.
- **Chants** — Sanskrit text, transliteration, meaning, recommended count, and the reference
  recitation (upload a file or paste a YouTube/hosted link with reciter credit). Replaces the
  current browser-only storage.
- **Live events** — schedule streams, edit the stream link, see who asked to be notified.
- **Donations** — manage the seven dāna classes and their drives (target, raised, need,
  volunteers), set the UPI ID/QR, and a pledge inbox to mark payments verified or rejected.
- **People** — member list with age/mode/region, birthday list for the month, and a personal
  birthday message per member.
- **Admins** — grant or remove admin rights by email.

## Technical notes

- Enable Lovable Cloud. Tables: `profiles`, `user_roles` (+ `has_role`), `panchang_days`,
  `festivals`, `festival_activities`, `rituals`, `chants`, `chant_audio`, `live_events`,
  `event_signups`, `donation_classes`, `donation_drives`, `donations`, `payment_settings`,
  `birthday_messages`. Every table gets explicit GRANTs, RLS on, public `SELECT TO anon` for
  published content only, owner-scoped policies for personal rows, and admin write policies
  via `has_role(auth.uid(),'admin')`.
- Reads/writes go through `createServerFn` in `src/lib/*.functions.ts`; public content uses a
  publishable-key server client, personal and admin work uses `requireSupabaseAuth` with an
  in-handler role check for admin mutations.
- Existing mock modules (`vedic-data`, `calendar-data`, `donation-data`, `chant-audio`) are
  kept as seed source: the first migration inserts today's real content from them so no screen
  is empty, then the app reads from the database.
- Admin surface: `/admin` stays a single route with tabbed sections; write forms use Zod
  validation on the server.
- Storage bucket for chant audio uploads and the UPI QR image.
- Google sign-in goes through the managed broker. Meta and Telegram buttons stay on the page
  but are marked "coming soon" until those providers are set up — they are not part of the
  managed sign-in yet.

## Needs from you

- The **email address of the admin head** so their account is granted admin on first sign-in.
- The Foundation's **UPI ID** (and QR image, if you have one) for real donations.

Both can be supplied after the build; until then a placeholder UPI ID is shown and admin
rights can be granted from the desk once the first admin exists.
