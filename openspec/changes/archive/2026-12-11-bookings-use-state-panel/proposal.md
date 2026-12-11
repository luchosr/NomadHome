# Proposal: bookings-use-state-panel

## Why

Follow-up of `share-status-components`, tracked in NH-163 (GitHub issue #163, refactors). That change moved the error panel of five pages into the shared `StatePanel`, but `MyBookingsPage` still renders an inline copy of the same markup in its `if (error || !data)` branch. The copy is byte-for-byte equivalent to `apps/web/src/components/StatePanel.tsx` and can drift from it.

## What Changes

Pure refactor. No visible change and no behavior change.

- The error branch of `MyBookingsPage` renders `<StatePanel>{t("error.generic.unexpected")}</StatePanel>` inside the existing `PageWrapper`, as `HostUpcomingPage` already does. The inline `div`, tile and `svg` are deleted.
- The "no local copy" source guard in `StatePanel.test.tsx` covers `MyBookingsPage` too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform`: the requirement "Work screen errors use one shared state panel" now lists the my-bookings page, so it covers six pages.

## Impact

- Code: `apps/web/src/pages/MyBookingsPage.tsx` and `apps/web/src/components/StatePanel.test.tsx`. The existing error test in `MyBookingsPage.test.tsx` (one alert, generic text, danger edge, tint, filled tile) stays unchanged and is the behavior guard.
- Breaking changes: no. Migration: none. No API, database, dictionary, dependency, `packages/ui` or `packages/shared` change.
- Out of scope: the panel variants in `BookingFormPage`, `ListingDetailPage` and `VerifyEmailPage`; any change to `StatePanel` itself.

## Risks & Mitigations

| Risk                                                   | Likelihood | Mitigation                                                          |
| ------------------------------------------------------ | ---------- | ------------------------------------------------------------------- |
| Rendered markup differs from the inline copy           | low        | Existing `MyBookingsPage` error test passes before and after        |
| The page keeps a stray unused import or local leftover | low        | Lint and typecheck; source guard asserts no local `StatePanel` copy |

## Rollout

Single PR, no feature flag.
