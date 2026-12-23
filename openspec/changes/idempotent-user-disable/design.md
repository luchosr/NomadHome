# Design: idempotent-user-disable

## Current behaviour (verified)

`AdminService.disableUser` calls `AdminRepository.disableUser`, which in one `prisma.$transaction` does `user.update` (sets `disabledAt = now`), `refreshToken.updateMany`, `authAuditEvent.create` (`user_disabled`, `metadata.adminId`), `listing.updateMany` (PUBLISHED and DRAFT to DISABLED), two `booking.findMany` and two `bookingFlag.createMany`. A missing user raises Prisma `P2025`, mapped by the service to `AdminTargetNotFoundError` and by the controller to 404 `USER_NOT_FOUND`. The controller returns `res.json(user)`.

The web client (`apps/web/src/api/admin.ts`, `AdminUsersPage.runAction`) treats any resolved promise as success and any rejection as an action failure shown through `ServerErrorAlert`. It ignores the response body and refetches the list.

`BookingFlag` has `id, bookingId, reason, adminId, createdAt` and `@@index([bookingId])`. There is no `resolvedAt` column in the schema today, although the admin spec mentions one. `enableUser` is a bare `user.update` and writes no audit event.

## Decision 1: answer for an already-disabled user

| Option                                                          | Pros                                                                                                                                                                                                                              | Cons                                                                                                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **A. 200 with the current user, no side effects** (recommended) | Idempotent in the HTTP sense (same request, same end state, same response shape). The web client needs no change: a 409 would render as an action failure on a state the admin asked for. Safe for retries after network timeouts | The caller cannot distinguish "I disabled it" from "it was already disabled"                                                           |
| B. 409 Conflict                                                 | Explicit signal                                                                                                                                                                                                                   | Breaks the UI contract (non-2xx is a failure), needs a new error code, a client change and a new string, for no consumer that needs it |

**Recommendation: A.** The response body is the user as stored, so `disabledAt` is the time of the first disable.

### Race safety

A read before the transaction, or a `findUnique` followed by `update` inside it, is not enough: under READ COMMITTED two requests can both read `disabledAt = null`. The gate is a single conditional write inside the transaction:

```ts
const { count } = await tx.user.updateMany({
  where: { id: userId, disabledAt: null },
  data: { disabledAt: new Date() },
});
if (count === 0) {
  const existing = await tx.user.findUnique({ where: { id: userId } });
  if (!existing) throw <not found>;   // keeps the 404 path
  return existing;                    // already disabled: no side effects
}
```

PostgreSQL takes a row lock on the first `UPDATE`; a concurrent `UPDATE ... WHERE disabledAt IS NULL` waits, re-evaluates the predicate after the first commit, matches zero rows and returns `count = 0`. Exactly one transaction continues into the cascade. After the cascade the transaction returns the updated user (`findUniqueOrThrow` in the same transaction).

`updateMany` does not raise `P2025`, so the not-found case needs an explicit signal. Smallest option: the repository returns `null` for a missing user and `AdminService.disableUser` throws `AdminTargetNotFoundError` on `null`. The existing `isPrismaNotFound` branch stays for the other methods.

## Decision 2: unique constraint on `BookingFlag (bookingId, reason)`

| Option                                                                  | Pros                                                                                                                                     | Cons                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Add `@@unique([bookingId, reason])`                                     | Database-level safety net                                                                                                                | Needs a migration that fails if duplicates already exist (the bug has produced them in dev and possibly prod), so it must first delete or merge duplicates, choosing which `adminId` and `createdAt` to keep. A destructive data step on a moderation table, plus `createMany` must switch to `skipDuplicates`. Larger blast radius than the bug |
| **No constraint; atomic gate plus in-transaction dedupe** (recommended) | No migration, no data rewrite. The gate already makes duplicates impossible from one disable; dedupe covers the enable-then-disable path | Does not protect against a future code path that inserts flags without the gate                                                                                                                                                                                                                                                                  |

**Recommendation: no constraint in this change.** Prefer the smaller change. A constraint plus a duplicate-cleanup migration can be a separate ticket if the team wants the safety net; this design does not block it.

Existing duplicate rows are left untouched. They are historical data, the cleanup rule is a product decision, and nothing here reads flags in a way that breaks on duplicates.

### Re-disable and flags

After `enable` then `disable`, the cascade is a real transition and runs again. Because the schema has no `resolvedAt` and `enableUser` does not touch flags, the earlier flags for the same bookings still exist. Creating them again would reproduce the duplicate problem through a legitimate path and contradict the issue's acceptance wording ("one flag per affected booking and reason"). The flag step therefore skips bookings that already have a flag with the same `reason`: query `bookingFlag.findMany({ where: { bookingId: { in: ids }, reason }, select: { bookingId: true } })` inside the transaction and `createMany` only the rest. This is open decision B below.

## Decision 3: other moderation endpoints

`enableUser`, `disableListing` and `enableListing` are single `update` calls with idempotent end state: repeating them rewrites `disabledAt` (listings: `status` and `disabledAt`) and nothing else. They write no audit event and no flags, so there is no duplicate-record defect. The only visible effect is a moved timestamp on repeat. Kept out of scope; the issue itself scopes the problem to `disableUser`.

Caveat for later: `disableListing` on an already-disabled listing moves `Listing.disabledAt`. If that timestamp starts to be used for reporting, the same gate pattern applies.

## Decision 4: re-enable then disable

`enableUser` sets `disabledAt = null`, so the next disable passes the gate (`count = 1`), runs the full cascade and writes exactly one new `user_disabled` event. The audit log therefore holds one event per real disable transition: disable, enable, disable yields two events. Enable writes no event today (the `compliance` spec lists `user.reenabled`, the code and enum do not); that drift is pre-existing and out of scope.

## Test strategy

API integration tests in `apps/api/src/admin-moderation.test.ts` (database-backed, skipped without `DATABASE_URL`, like the existing ones). Concurrency: fire several `PATCH` calls with `Promise.all`; Express handles them on separate connections from the Prisma pool, so the row lock path is exercised. The test asserts exact counts, not timing.

## Open decisions for the human

- **A.** Already-disabled answer: 200 with current user (recommended) or 409.
- **B.** Re-disable after re-enable: skip flags that already exist for the same booking and reason (recommended) or always create a new set of flags per real disable.
- **C.** `BookingFlag` unique constraint: deferred (recommended) or included here with a duplicate-cleanup migration.
- **D.** Cleanup of existing duplicate flags: not done here (recommended) or a one-off script.
