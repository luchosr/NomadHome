# Proposal: admin-table-refetch-states

## Why

Follow-up of NH-146, tracked in NH-163 (GitHub issue #163, behaviour). Two defects on both `AdminUsersPage` and `AdminListingsPage`:

1. `runAction` calls `invalidateQueries` without awaiting it and clears `pendingId` in `finally`. The action is enabled again while the row still shows the old status and label, so the same action can be sent a second time.
2. The error branch is `if (error || !data)`. A failed background refetch (after an action, on window focus or on reconnect) keeps `data` but sets `error`, so the loaded table is replaced by the error panel and keyboard focus is lost.

## What Changes

- After a successful action both pages await the list refetch before clearing `pendingId`.
- Both pages show the full-page `StatePanel` only when there is no data.
- With data loaded and the latest refetch failed, the page keeps the list and shows the existing `error.generic.unexpected` string in the existing `ServerErrorAlert` above it. The alert disappears when a later refetch succeeds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin`: modifies the pending and error feedback requirement and the focus-retention requirement; adds a requirement for failed refetches.
- `platform`: modifies "Admin screen states are flat panels" so the error panel is selected only when there is no list to show.

## Impact

- **Code**: `apps/web/src/pages/AdminUsersPage.tsx`, `apps/web/src/pages/AdminListingsPage.tsx`, their tests, the two admin e2e specs and `apps/web/DESIGN.md`.
- **Breaking changes**: no.
- **Migration required**: no. No API, database, dictionary, dependency, `packages/ui` or `packages/shared` change.
- **Out of scope**: the City column layout item of issue #163; other pages that use `error || !data`; a retry button; changes to query retry or refetch settings; API idempotency of the moderation endpoints.

## Decisions

- Await inside `runAction`: `await queryClient.invalidateQueries(...)`. It does not reject when the refetch fails, so a refetch failure is never reported as an action failure.
- One alert slot: the action error wins, otherwise the refetch error is shown. No new component or string.
- The initial load failure keeps the current `StatePanel`.
- No `design.md`: there is no other architectural choice.

## Risks & Mitigations

| Risk                                                                                                                                                                                                                       | Likelihood | Mitigation                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| The pending window now includes the refetch. With the default three retries a failing refetch keeps it open for about 7 seconds plus request time, and the one-action-per-page guard silently ignores other rows meanwhile | Medium     | Accepted: one action per page is existing behaviour                                      |
| After a failed refetch the row still shows the old status and its action is enabled. A second user disable writes another audit event and duplicate booking flags                                                          | Low        | The alert tells the admin that something failed. API idempotency is a separate follow-up |
| A background refetch that fails with 401 or 403 now leaves the previously loaded list on screen                                                                                                                            | Low        | The data was already displayed and the API still rejects every action                    |
| Existing tests assert "not pending" as soon as the second list call starts                                                                                                                                                 | Certain    | Update them to wait, in the red step                                                     |

## Rollout

Single pull request, no feature flag.
