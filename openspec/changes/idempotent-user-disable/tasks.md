# Tasks: idempotent-user-disable

## 1. Red tests (QA)

- [x] 1.1 `apps/api/src/admin-moderation.test.ts`: disable the same host (with an upcoming host booking and an upcoming guest booking) twice. Assert both responses are 200, `disabledAt` of the second response and of the stored user equals the first, exactly one `AuthAuditEvent` with `event = user_disabled` for the user, and exactly one `BookingFlag` per booking and reason
- [x] 1.2 Same file: disable, `PATCH .../enable`, disable again. Assert two `user_disabled` events, `disabledAt` newer than the first, and still one `BookingFlag` per booking and reason (dedupe on re-disable)
- [x] 1.3 Same file: fire several `PATCH .../disable` calls for the same enabled user with `Promise.all`. Assert all 200, one audit event, one flag per booking and reason
- [x] 1.4 Same file: a second disable does not touch listings or refresh tokens (re-publish a listing, or add an active refresh token, after the first disable and assert it is unchanged after the second)
- [x] 1.5 Same file: disabling an unknown user id still returns 404 `USER_NOT_FOUND` and writes no audit event
- [x] 1.6 Run the file against a database and confirm 1.1 to 1.4 fail for the expected reason (duplicates, moved `disabledAt`) and 1.5 passes

## 2. Implementation (Backend)

- [x] 2.1 `apps/api/src/repositories/admin.repository.ts`: replace `tx.user.update` with `tx.user.updateMany({ where: { id: userId, disabledAt: null }, data: { disabledAt: new Date() } })`. On `count === 0` return the existing user via `findUnique` in the same transaction, or `null` when the user does not exist, before any other write
- [x] 2.2 Same file: after the cascade, skip bookings that already have a `BookingFlag` with the same reason (one `findMany` per reason inside the transaction) before `createMany`; return the updated user
- [x] 2.3 `apps/api/src/services/admin.service.ts`: throw `AdminTargetNotFoundError` when the repository returns `null`; keep the `P2025` mapping for the other methods
- [x] 2.4 Confirm the controller, routes, `apps/web`, `packages/db` schema and migrations are unchanged

## 3. Verification

- [x] 3.1 Run the API test file against a database and confirm green, including the concurrent case several times in a row to rule out flakiness
- [x] 3.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `openspec validate idempotent-user-disable --strict`
- [ ] 3.3 Confirm the PR description links issue #170 and the change-id, and notes that existing duplicate `BookingFlag` rows are not cleaned up
