# Proposal: share-status-components

## Why

Follow-ups of the identity restyles, tracked in NH-146 (GitHub issue #146, refactors). Five pages hold byte-identical copies of an error `StatePanel`, two pages hold an identical booking `StatusTag`, and `ListingCard` uses the `Badge` pill primitive only to override most of it. Each copy can drift on its own.

## What Changes

Pure refactor. No visible change and no behavior change.

- One shared `StatePanel` in `apps/web/src/components/` replaces the local copies in `AdminListingsPage`, `AdminUsersPage`, `EditListingPage`, `HostListingsPage` and `HostUpcomingPage`.
- One shared `BookingStatusTag` replaces the identical `StatusTag`, `TAG_SHAPE` and `statusLabel` in `HostUpcomingPage` and `MyBookingsPage`.
- `ListingCard` renders a local `span` for its type tag instead of `Badge`, with the same computed look. `Badge` stays exported by `packages/ui`.

The type tag's current radius is **4px on all four corners**, not square. `ListingCard` passes `rounded-none`, but the `Badge` base class `rounded-pill` (4px) is kept by `cn` and emitted later in the CSS, so it wins. The local span keeps 4px, and `apps/web/DESIGN.md`, which says the tag is square, is corrected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform`: adds requirements for the shared state panel, the shared booking status tag and the listing card type tag; modifies the host bookings requirement (the tag is no longer local) and the three "changes no behavior" requirements that list these follow-ups as open.

## Impact

- Code: two new components in `apps/web/src/components/`, six pages, `ListingCard.tsx`, tests, `apps/web/DESIGN.md` and its `.impeccable/design.json` sidecar.
- Breaking changes: no. Migration: none. No API, database, dictionary, dependency or `packages/ui` change.
- Out of scope: the different panel variants in `BookingFormPage`, `ListingDetailPage` and `VerifyEmailPage` (`Panel`); `ListingStatusTag` and `AccountStatusTag`; changing or removing `Badge`; making the type tag square.

## Risks & Mitigations

| Risk                                                         | Likelihood | Mitigation                                                   |
| ------------------------------------------------------------ | ---------- | ------------------------------------------------------------ |
| The local span is written square, following the dead class   | medium     | Computed-style e2e guard captured before the change          |
| Copy guards stop scanning `t()` keys that move to components | certain    | Add the new component source to `HostCopy` and `BookingCopy` |
| Confusion with the other local `StatePanel` variants         | low        | The requirement names the five pages that use the shared one |

## Rollout

Single PR, no feature flag.
