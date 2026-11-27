# Tasks: fix-layout-defects

## 1. Red tests (QA)

- [ ] 1.1 `apps/web/e2e/layout-defects.spec.ts` (new), host bookings: with an unbroken title (about 100 characters) and guest email (about 120) at 1440x900, assert the table container does not scroll horizontally, every header and cell is inside it, and both strings wrap
- [ ] 1.2 Same file, admin listings: at 640 and 767 the cards show, the table is hidden and neither the document nor the list scrolls horizontally; at 768 the table shows and the cards are hidden. Guard: the users page shows its table at 640
- [ ] 1.3 Same file, calendar colours: as a guest with a selected multi-night range, assert computed ember background and border and ink text on range start and end, stone on middle days and ember arrow fill; with no selection, today's text is ink
- [ ] 1.4 Same file, calendar layout: at 360, 767 and 1440 the left and right gaps inside the panel body differ by at most 1px and there is no document overflow; day cell and button are 40px/38px at 360 and 44px/42px at 1440 (the sizing assertions are guards and pass today)
- [ ] 1.5 `apps/web/src/pages/AdminListingsPage.test.tsx`: change the layout class assertions to `md:block` and `md:hidden`; keep the `w-full sm:w-auto` action assertion
- [ ] 1.6 `apps/web/src/pages/HostUpcomingPage.test.tsx`: assert the title and email boxes carry their `max-w-[…]` cap and `[overflow-wrap:anywhere]`
- [ ] 1.7 Run the new and changed tests and confirm the non-guard assertions fail for the expected reason

## 2. Implementation (Frontend)

- [ ] 2.1 `apps/web/src/pages/HostUpcomingPage.tsx`: wrap the table title and guest email in `max-w-[18rem]` and `max-w-[14rem]` boxes with `[overflow-wrap:anywhere]`
- [ ] 2.2 `apps/web/src/pages/AdminListingsPage.tsx`: `sm:hidden` to `md:hidden` on the card list and `sm:block` to `md:block` on the table container; leave the action classes unchanged
- [ ] 2.3 `apps/web/src/components/DateRangePicker.tsx`: move the colour variables from the wrapper `div` to the `DayPicker` `style` prop
- [ ] 2.4 Centre the calendar in the booking panel (`DateRangePicker.tsx` or `ListingDetailPage.tsx`), keeping the `.rdp-root` day sizing classes working

## 3. Docs and verification

- [ ] 3.1 `apps/web/DESIGN.md`: record the admin listings `md` switch (users stays `sm`), the host table wrapping, and the calendar colours, their placement on the calendar root and the centring
- [ ] 3.2 DESIGN.md check: verify the result against the Ember Text, No White and long-string rules, with screenshots at 360, 767 and 1440
- [ ] 3.3 Confirm `admin-identity`, `host-identity`, `listing-detail-identity`, `us-8.2-admin-listings` and `button-link-variants` e2e specs stay green without edits
- [ ] 3.4 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate fix-layout-defects --strict`
