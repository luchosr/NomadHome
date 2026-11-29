# Tasks: share-status-components

## 1. Guards and red tests (QA)

- [x] 1.1 `apps/web/e2e/search.spec.ts`: add a guard on the result card type tag computed style (4px radius on all corners; 0 top and left border, 2px solid ink bottom and right border; ember fill, ink text; 4px 12px padding; 12px bold; absolute at top 0, left 0). It MUST pass before any source change
- [x] 1.2 New `apps/web/src/components/StatePanel.test.tsx`: `role="alert"`, one `h1` holding the children, `aria-hidden` filled tile, danger edge and tint classes (red: component does not exist)
- [x] 1.3 New `apps/web/src/components/BookingStatusTag.test.tsx`: label and shape classes for the four statuses, marker only on completed, no pill (red: component does not exist)
- [x] 1.4 Same two files: assert through `?raw` imports that the five pages import `StatePanel` and define no local one, and that `HostUpcomingPage` and `MyBookingsPage` import `BookingStatusTag` and define no `StatusTag`, `TAG_SHAPE` or `statusLabel` (red)
- [x] 1.5 `apps/web/src/components/ListingCard.test.tsx`: assert the type tag classes (`rounded-lg`, no `rounded-none` or `rounded-pill`) and, through `?raw`, no `Badge` import (red)
- [x] 1.6 `apps/web/src/pages/HostCopy.test.ts` and `BookingCopy.test.ts`: add `../components/BookingStatusTag.tsx?raw` to `SOURCES` so the moved `booking.dashboard.status_*` calls stay scanned; baselines do not change
- [x] 1.7 Run the changed tests: guards pass, new assertions fail for the expected reason

## 2. Implementation (Frontend)

- [ ] 2.1 Add `apps/web/src/components/StatePanel.tsx` (markup moved verbatim) and use it in `AdminListingsPage`, `AdminUsersPage`, `EditListingPage`, `HostListingsPage` and `HostUpcomingPage`; delete the local functions
- [ ] 2.2 Add `apps/web/src/components/BookingStatusTag.tsx` (markup, `TAG_SHAPE` and `statusLabel` moved verbatim) and use it in `HostUpcomingPage` and `MyBookingsPage`; delete the local code
- [ ] 2.3 `apps/web/src/components/ListingCard.tsx`: replace `Badge` with a `span` classed `absolute left-0 top-0 inline-flex items-center rounded-lg border-0 border-b-2 border-r-2 border-solid border-border bg-ember px-3 py-1 text-xs font-bold text-fg`

## 3. Docs

- [ ] 3.1 `apps/web/DESIGN.md`: record the shared `StatePanel` and `BookingStatusTag`; state that the listing card type tag is a local span with a 4px radius (correct "square" and "Radius is 0 for ... image-bearing badges") and that no app screen renders `Badge`
- [ ] 3.2 `apps/web/.impeccable/design.json`: update any statement made false by 3.1

## 4. Verification

- [ ] 4.1 Confirm `AdminCopy`, `ButtonLinkCopy`, the admin page source assertions, the page tests and the `host-identity`, `admin-identity` and `booking-payment-identity` e2e stay green without edits
- [ ] 4.2 Confirm `packages/ui` and `packages/shared` are unchanged
- [ ] 4.3 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate share-status-components --strict`
