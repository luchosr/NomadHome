# Tasks: self-host-landing-photos

## 1. Red tests (QA)

- [ ] 1.1 `apps/web/src/pages/home/LandingPhotos.test.tsx`: add a source guard using `import.meta.glob("/src/**/*.{ts,tsx}", { query: "?raw", eager: true })` that fails if any non-test file contains `images.unsplash.com` or `picsum.photos`
- [ ] 1.2 Same file: render `CoLivingSection` and `WorkspaceSection` (or `HomePage` with the existing test setup) and assert each photo's `src` is not an absolute URL, `width` and `height` are numeric, `loading="lazy"`, and the alt equals the dictionary string
- [ ] 1.3 Same file: assert `apps/web/src/assets/landing/coliving.webp` and `workspace.webp` exist and are at most 250 KB each (use `node:fs` with a path relative to the test file)
- [ ] 1.4 Run the file and confirm the new tests fail for the expected reasons (remote URLs found, missing files)

## 2. Assets (Frontend)

- [ ] 2.1 Open each photo on unsplash.com (find it by its legacy id or visual match), confirm the photographer, page URL and that the Unsplash License (not Unsplash+) applies, and that no identifiable-person concern exists. Fill the table in `design.md` D6. If it cannot be confirmed, stop and report to the human (open decision 1)
- [ ] 2.2 Download the originals into a scratch directory outside the repo; export co-living at 1600 px wide and workspace at 1200 px wide with the same crop as the old URLs (`fit=crop`), then encode with `cwebp -q 80` into `apps/web/src/assets/landing/coliving.webp` and `workspace.webp`. Record the final pixel sizes
- [ ] 2.3 `apps/web/src/pages/home/CoLivingSection.tsx`: import the local file, use it as `src`, add `width` and `height`, keep `alt`, classes and `loading="lazy"`
- [ ] 2.4 `apps/web/src/pages/home/WorkspaceSection.tsx`: the same as 2.3
- [ ] 2.5 Run the new test file and confirm it is green

## 3. Docs and verification

- [ ] 3.1 `apps/web/DESIGN.md`: add one line stating landing photographs are bundled under `src/assets/landing/` and never hot-linked
- [ ] 3.2 Visually compare the landing at 360 px and at desktop width before and after (crop and height unchanged); confirm in the network panel that no request goes to `images.unsplash.com`
- [ ] 3.3 Confirm `packages/*`, `apps/api` and `packages/db` are unchanged
- [ ] 3.4 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` and `openspec validate self-host-landing-photos --strict`
