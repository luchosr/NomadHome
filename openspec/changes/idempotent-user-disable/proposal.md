# Proposal: idempotent-user-disable

## Why

Tracked in NH-170 (GitHub issue #170, bug). `AdminRepository.disableUser` runs the whole transaction on every call, whether or not the user is already disabled. A repeated request therefore:

- overwrites `User.disabledAt` with a new timestamp, losing the time of the real disable;
- appends another `user_disabled` row to the append-only `AuthAuditEvent` log, so the log claims transitions that never happened;
- inserts another `BookingFlag` row for every upcoming confirmed booking. `BookingFlag` has no unique constraint (only `@@index([bookingId])`), so each call adds duplicates the admin must triage.

The admin UI can trigger this: after a failed list refetch the row keeps its old status and Disable stays enabled (noted in `admin-table-refetch-states`, which left API idempotency as a follow-up). Two admins, or a double submit, can also race.

## What Changes

- Disabling a user that is already disabled succeeds with HTTP 200 and the current user, and has no side effects: `disabledAt` is unchanged, no audit event, no flags, no token revocation, no listing change.
- The "already disabled?" check and the writes are one atomic step inside the transaction, so concurrent requests produce exactly one real disable.
- A real disable that follows a re-enable still runs the full cascade and writes one audit event. It does not create a second flag for a booking that already has a flag with the same reason.
- No schema change, no migration, no web client change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin`: modifies the `disable-user` requirement and adds idempotency, concurrency and re-disable scenarios.

`compliance` is not modified: its audit requirement already says each `user_disabled` record is an appended event; this change only stops the system from appending events for non-transitions.

## Impact

- **Code**: `apps/api/src/repositories/admin.repository.ts` (and, if the not-found signal changes, `apps/api/src/services/admin.service.ts`), plus `apps/api/src/admin-moderation.test.ts`.
- **Breaking changes**: no. The response status and body shape for a repeated disable stay 200 plus the user; only `disabledAt` now keeps its first value.
- **Migration required**: no.
- **Out of scope**: a unique constraint on `BookingFlag`; idempotency of `enableUser`, `disableListing`, `enableListing`; writing an audit event on re-enable; the `compliance` naming drift (`user.disabled` in the spec versus `user_disabled` in code); the web client.

## Decisions

See `design.md` for the options and tradeoffs. Summary: 200 with the current user (not 409); conditional `updateMany` inside the transaction as the atomic gate; per-booking-and-reason dedupe of flags inside the same transaction instead of a unique constraint; other moderation endpoints untouched.

## Risks & Mitigations

| Risk                                                                                | Likelihood                    | Mitigation                                                                                                |
| ----------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| A caller cannot tell a repeated disable from a first one (both 200)                 | Low                           | The web client only needs the resulting state. `disabledAt` shows the first disable time                  |
| Concurrent requests both pass a check made outside the transaction                  | Medium if implemented naively | The gate is `updateMany where disabledAt = null` inside the transaction; the test fires parallel requests |
| Existing duplicate `BookingFlag` rows in dev or prod are not cleaned by this change | Certain                       | Accepted and documented; dedupe only prevents new ones. Cleanup, if wanted, is a separate data task       |
| Dedupe check and insert race with a concurrent real disable of the same user        | Very low                      | Both run behind the row-level gate, so only one transaction per transition reaches the flag step          |

## Rollout

Single pull request, no feature flag.
