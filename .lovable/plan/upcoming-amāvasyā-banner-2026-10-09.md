# Upcoming Amāvasyā banner

## Goal
Add a prominent Home banner for the next Amāvasyā, calculated for the user’s active location and time zone. It will remain consistent with the location chip, saved home city, and travel GPS override already used by the Panchang.

## What users will see
- A dark moon-themed banner near the top of Home, immediately after any birthday greeting and before the daily Panchang.
- **Upcoming Amāvasyā** with its local date, the Amāvasyā tithi start and end times, and the active place/time-zone abbreviation.
- A clear live status:
  - before it starts: **Begins in 2 days 6 hours**;
  - while it is active: **Amāvasyā is underway · ends in 8 hours 20 minutes**;
  - close to the boundary: minutes are shown for useful precision.
- A restrained progress line showing how near the observance is, plus a **View in calendar** action.
- Elder Mode keeps the same information but uses larger type and a simpler countdown.

## Calculation and behavior
1. Extend the existing Lahiri astronomy module to find the next Amāvasyā tithi window from the Moon–Sun elongation:
   - start at 348° (the beginning of the 30th tithi);
   - end at 0° (the astronomical new moon and end of Amāvasyā);
   - convert both instants into the user’s active IANA time zone.
2. Recalculate whenever the active location changes. The exact lunar instants are global, while the displayed clock times and calendar date follow the user’s location.
3. Update the remaining-time text every minute without causing server/client hydration differences.
4. If astronomy calculation is unavailable, omit the banner rather than showing an estimated or incorrect date.

## Calendar connection
- Add a date search parameter to the Calendar page so **View in calendar** opens the correct local Amāvasyā date already selected.
- Keep the month cursor synchronized with that selected date, including direct links and browser navigation.
- Mark the locally calculated Amāvasyā day from the same astronomy source, replacing the calendar’s rough lunar-cycle marker for this case.

## Visual treatment
- Reuse the existing semantic palette and surfaces: deep warm slate, muted gold, cream, and saffron accents.
- Use a crescent/dark-moon icon and subtle progress motion; respect reduced-motion settings.
- Keep the banner compact enough that the daily Panchang remains visible in the first mobile scroll.

## Validation
- Verify a known date in at least two distant locations, such as New Delhi and New York, confirming the same lunar instant but correct local date/time labels.
- Check the three countdown states: upcoming, underway, and boundary-minute display.
- Verify Home and Calendar on mobile and desktop, in Youth and Elder modes, and in light and dark themes.
- Confirm the location chip immediately refreshes the banner and that the Calendar action opens the intended date.

## Technical details
- Add a pure `nextAmavasya(at, geo)` result to `src/lib/astro.ts`; cache by tithi window and time zone.
- Add a focused `AmavasyaBanner` presentation component with a hydration-safe minute clock.
- Calendar selection moves from local-only state to validated URL search state for `date`, following the project’s TanStack routing conventions.
- No database, admin setting, notification subscription, or paid service is required.