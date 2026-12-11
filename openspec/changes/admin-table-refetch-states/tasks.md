# Tasks: admin-table-refetch-states

## 1. Red tests (QA)

- [ ] 1.1 `apps/web/src/pages/AdminUsersPage.test.tsx`: for Disable and Re-enable, in the table and card layouts, resolve the action and hold the second list call. Assert the focused button keeps `aria-disabled="true"` and a click, Enter and Space send no second request; then resolve the list with the flipped row and wait for the opposite action without `aria-disabled="true"`
- [ ] 1.2 `apps/web/src/pages/AdminListingsPage.test.tsx`: the same as 1.1
- [ ] 1.3 `apps/web/src/pages/AdminUsersPage.test.tsx`: reject the second list call (the test client already has `retry: false`). In both layouts assert the same button node is still mounted, focused, with its old label and not pending; exactly one alert with the generic text and no `h1` inside; the page `h1` remains. Then run a successful refetch and assert the alert is gone
- [ ] 1.4 `apps/web/src/pages/AdminListingsPage.test.tsx`: the same as 1.3
- [ ] 1.5 Both page test files: with a failed refetch alert on screen, start an action that fails and assert exactly one alert holding the action message
- [ ] 1.6 Both page test files: where a test asserts "not pending" right after the second list call starts, wrap that assertion in `waitFor`. Keep the existing first-load error test unchanged
- [ ] 1.7 Run both files and confirm the new assertions fail for the expected reason

## 2. Implementation (Frontend)

- [ ] 2.1 `apps/web/src/pages/AdminUsersPage.tsx`: `await` the `invalidateQueries` call in `runAction`
- [ ] 2.2 `apps/web/src/pages/AdminUsersPage.tsx`: change the panel condition to `!data` and pass `actionError ?? (error ? t("error.generic.unexpected") : null)` to the existing `ServerErrorAlert`
- [ ] 2.3 `apps/web/src/pages/AdminListingsPage.tsx`: the same as 2.1
- [ ] 2.4 `apps/web/src/pages/AdminListingsPage.tsx`: the same as 2.2

## 3. E2E (QA)

- [ ] 3.1 `apps/web/e2e/us-8.1-admin-users.spec.ts`: after a successful PATCH, hold the list GET and assert the button stays focused and pending; release it and assert the opposite action. Then, in a second case, answer the refetch GETs with 500 and assert the table, the focused button and the alert (the app retries three times, so allow 15 s for the alert)
- [ ] 3.2 `apps/web/e2e/us-8.2-admin-listings.spec.ts`: the same as 3.1

## 4. Docs and verification

- [ ] 4.1 `apps/web/DESIGN.md`: in the admin "Moderation actions" bullet, document that pending lasts until the list is refetched and that a failed refetch keeps the list and shows the alert
- [ ] 4.2 Confirm `packages/ui`, `packages/shared`, `apps/api` and `apps/web/src/api` are unchanged
- [ ] 4.3 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate admin-table-refetch-states --strict`
