# Tasks: label-listing-photos

## 1. Red tests (QA)

- [x] 1.1 `apps/web/src/pages/ListingDetailPage.test.tsx`: replace the `img[aria-hidden='true']` selector and `alt=""` assertion in "gallery: thumbnails are flat, edged and not interactive" with lookups by name `Photo 2` and `Photo 3`, assert no `aria-hidden`, keep the edge and non-interactive assertions; update the selector-assumptions comment
- [x] 1.2 Same file: add a test with unordered photos at positions 7, 0 and 3 asserting the primary alt is the title and the thumbnails are `Photo 2` and `Photo 3` by sort order
- [x] 1.3 `apps/web/src/components/ListingPhotosCard.test.tsx`: assert through a `?raw` import that the component reads `t("listings.photo.label")` and holds no `Photo ${` literal; keep the `Photo 1` / `Photo 2` assertions (guard); update the header comment
- [x] 1.4 `apps/web/src/pages/ButtonLinkCopy.test.ts`: add `"listings.photo.label": "Photo"` to `BASELINE` (it asserts the exact key set read by `ListingDetailPage.tsx`)
- [x] 1.5 `apps/web/e2e/listing-detail-identity.spec.ts`: select thumbnails by alt `Photo 2` / `Photo 3` instead of `img[aria-hidden='true']` and `alt=""`; update the header comment
- [x] 1.6 Run the changed tests and confirm the non-guard assertions fail for the expected reason

## 2. Implementation (Frontend)

- [ ] 2.1 `packages/shared/src/strings/en.ts`: add `listings.photo.label: "Photo"`
- [ ] 2.2 `apps/web/src/pages/ListingDetailPage.tsx`: set each thumbnail alt to `` `${t("listings.photo.label")} ${index + 2}` `` over the sorted thumbnails and remove `aria-hidden`
- [ ] 2.3 `apps/web/src/components/ListingPhotosCard.tsx`: set the alt to `` `${t("listings.photo.label")} ${index + 1}` ``

## 3. Verification

- [ ] 3.1 Confirm `HostCopy.test.ts` (`host.photos` key set is unchanged) and `host-identity` e2e stay green without edits
- [ ] 3.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate label-listing-photos --strict`
