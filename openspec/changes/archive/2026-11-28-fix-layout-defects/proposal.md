# Proposal: fix-layout-defects

## Why

Follow-up of NH-146 (GitHub issue #146, layout group). Three layout defects are visible today:

- On `/host/upcoming`, a long unbroken listing title or guest email pushes table columns out of view.
- On `/admin/listings`, the table appears from 640px, where it does not fit, so 640-767px scrolls horizontally.
- The booking calendar shows the library's default blue: `react-day-picker` redeclares its colour variables on `.rdp-root`, which overrides the values set on our wrapper. The calendar also sits off-centre in the booking panel.

## What Changes

- `HostUpcomingPage` wraps the listing title and guest email cells with the admin table pattern (max width plus `[overflow-wrap:anywhere]`).
- `AdminListingsPage` switches from cards to the table at `md` (768px) instead of `sm` (640px).
- `DateRangePicker` passes its colour variables through the `DayPicker` `style` prop, and the calendar is centred in the listing detail booking panel.
- Tests cover all three; `apps/web/DESIGN.md` is updated.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform`: adds the host table wrapping and booking calendar requirements; renames and modifies the admin list layout requirement; modifies the moderation actions, admin 360px and booking panel requirements.

## Impact

- Code: `apps/web/src/pages/HostUpcomingPage.tsx`, `apps/web/src/pages/AdminListingsPage.tsx`, `apps/web/src/components/DateRangePicker.tsx`, possibly `apps/web/src/pages/ListingDetailPage.tsx`; tests and `apps/web/DESIGN.md`.
- Breaking changes: no. Migration: none. No API, database, dependency or copy change.
- Out of scope: the admin users table breakpoint, the host bookings breakpoint, any other restyle.

## Risks & Mitigations

| Risk                                          | Likelihood | Mitigation                                                       |
| --------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| jsdom cannot prove layout or computed colour  | high       | Playwright e2e is the proof; unit tests only guard classes       |
| The month arrows turn ember (3.19:1 on paper) | certain    | Non-text glyph, above the 3:1 minimum; checked against DESIGN.md |
| Centring breaks the 360px fit or day sizing   | low        | e2e measures day cells and panel bounds                          |

## Rollout

Single PR, no feature flag.
