# Proposal: self-host-landing-photos

## Why

Issue #121 (NH-121, follow-up of NH-118 design D8) asked to replace synthetic landing content and placeholder photos before launch and says the landing photos must be "real or properly licensed and self-hosted". Most of that issue is already done on `main`: the stats strip, testimonial, example rate and workspace status strip are gone, featured stays come from the real search API, locations are editorial links, and no `SYNTHETIC` comment remains in `apps/web/src/pages/home/`.

Two requirements are still open. `CoLivingSection.tsx` and `WorkspaceSection.tsx` hot-link two Unsplash photos (`photo-1560184897-ae75f418493e` and `photo-1497366216548-37526070297c`) from `images.unsplash.com`. That means a third-party request on every landing visit, no control over availability or the transform URL, and no recorded licence provenance.

## What Changes

- Two new photos replace the two hot-linked ones (the landing imagery changes visibly). They are downloaded, optimised and committed under `apps/web/src/assets/landing/`, and imported through Vite so the build hashes and serves them from our own origin.
- Both `<img>` elements point at the imported local files. Alt text keys, sizing classes, crop and `loading="lazy"` stay as they are, so the layout is unchanged; only the pictures are different.
- Both `<img>` elements gain intrinsic `width` and `height` attributes so the browser reserves the space before the file loads.
- A source guard test fails if any file under `apps/web/src` references a remote image host again.
- Photo ids, photographer and licence note are recorded in `design.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform`: adds a requirement that the landing page serves its photographs from the application's own origin.

## Impact

- **Capabilities affected**: `platform`.
- **Code**: `apps/web/src/pages/home/CoLivingSection.tsx`, `apps/web/src/pages/home/WorkspaceSection.tsx`, two new image files, one new test file, `apps/web/DESIGN.md` (one line on image sourcing).
- **Breaking changes**: no.
- **Migration required**: no. No API, database, dictionary, dependency or `packages/*` change.
- **Out of scope**: `packages/db/prisma/seed.ts` and `patch-photos.ts` picsum URLs (development data); the picsum URL in `apps/web/e2e/us-4.1-booking.spec.ts` (a mocked listing photo); host-uploaded listing photos; a CSP (none exists today); art direction, new photos or `srcset` variants.

## Decisions

- Revised by the human during implementation: the original two photos could not be traced to a photo page, so they are replaced by two Unsplash photos whose pages and free license were verified (see `design.md` D6), and self-hosted. The Unsplash License allows copying, modifying and distributing photos for commercial use without permission or attribution.
- Files live in `apps/web/src/assets/landing/`, imported through Vite. See `design.md` for the rationale and the format choice.

## Risks & Mitigations

| Risk                                                                 | Likelihood | Mitigation                                                                                                                     |
| -------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| The photographer or licence cannot be confirmed from the photo pages | Medium     | Task 2.1 confirms it before the files are committed; unresolved means a human decision (see design.md, open decision 1)        |
| Re-encoding changes how the crop looks                               | Low        | Export at the dimensions the page already requests (1600 and 1200 px wide, same `fit=crop` framing) and compare in the browser |
| Larger repo size from two binaries                                   | Low        | WebP budget of 250 KB per file, enforced by a test                                                                             |
| The photos show identifiable people                                  | Low        | Check during 2.1; replace the photo if a model or property release concern appears                                             |

## Rollout

Single PR, no flag. Users see two different landing photos, and no third-party image request.
