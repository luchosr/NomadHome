# Proposal: label-listing-photos

## Why

Follow-up of NH-146 (GitHub issue #146, gallery alt text). Two gaps remain:

- On `/listings/:id`, gallery thumbnails have `alt=""` and `aria-hidden`, so screen reader users cannot tell that the listing has more than one photo.
- The host photos card builds its alt text from a hard-coded English word instead of the `t()` dictionary.

## What Changes

- Each listing detail thumbnail gets the alt text `Photo N`, where N is its 1-based place in the sorted gallery (the first thumbnail is `Photo 2`), and loses `aria-hidden`. Thumbnails stay non-interactive. The primary photo keeps the listing title as alt.
- The host photos card reads the word `Photo` through `t()`; the rendered text does not change.
- One new dictionary key, `listings.photo.label` = `Photo`, shared by both. `t()` takes only a key, so the number is composed next to it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform`: adds the numbered listing photo alt requirement; modifies the host restyle requirement so the hard-coded photo alt is no longer an open follow-up.

## Impact

- Code: `packages/shared/src/strings/en.ts`, `apps/web/src/pages/ListingDetailPage.tsx`, `apps/web/src/components/ListingPhotosCard.tsx`, and their tests.
- Breaking changes: no. Migration: none. No API, database or dependency change.
- Out of scope: per-photo captions or descriptions (no database field exists), landing page images, `ListingCard`.

## Risks & Mitigations

| Risk                                                  | Likelihood | Mitigation                                                     |
| ----------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| `Photo N` says nothing about what the picture shows   | certain    | Accepted: no description data exists; position is still useful |
| Tests that select thumbnails by `aria-hidden` break   | certain    | Updated in the red phase                                       |
| Copy guard with an exact key set fails on the new key | certain    | `ButtonLinkCopy.test.ts` baseline gains the key                |

## Rollout

Single PR, no feature flag.
