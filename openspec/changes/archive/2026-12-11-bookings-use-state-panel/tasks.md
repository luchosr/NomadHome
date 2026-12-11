# Tasks: bookings-use-state-panel

## 1. Guards and red test (QA)

- [x] 1.1 Run `apps/web/src/pages/MyBookingsPage.test.tsx` error test (one `role="alert"`, generic text, solid danger edge, tint fill, `aria-hidden` filled tile). It MUST pass before any source change
- [x] 1.2 `apps/web/src/components/StatePanel.test.tsx`: add `MyBookingsPage` (`../pages/MyBookingsPage.tsx?raw`) to the source guard list so it must import the shared `StatePanel` and define no local one (red: the page renders an inline copy and does not import it)
- [x] 1.3 Run the changed tests: the behavior guard passes, the new source assertion fails for the expected reason

## 2. Implementation (Frontend)

- [x] 2.1 `apps/web/src/pages/MyBookingsPage.tsx`: import `StatePanel` from `../components/StatePanel.js` and replace the inline error `div` with `<StatePanel>{t("error.generic.unexpected")}</StatePanel>`, keeping the `PageWrapper`

## 3. Verification

- [x] 3.1 Confirm `MyBookingsPage.test.tsx`, `MyBookingsPage.modals.test.tsx` and the booking e2e stay green without edits
- [x] 3.2 Confirm `packages/ui`, `packages/shared` and `StatePanel.tsx` are unchanged
- [x] 3.3 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate bookings-use-state-panel --strict`
