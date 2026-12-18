# Design: self-host-landing-photos

## D1. Where the files live

`apps/web/src/assets/landing/coliving.webp` and `apps/web/src/assets/landing/workspace.webp`, imported in the components (`import colivingPhoto from "../../assets/landing/coliving.webp"`).

- Alternative: `apps/web/public/`. Rejected: files there are served unhashed at a fixed URL, so a replaced photo can be served stale from caches, and nothing checks at build time that the file exists.
- Vite gives imported assets a content hash (long-lived cache) and fails the build if a file is missing. `vite/client` types are already referenced in `apps/web/src/vite-env.d.ts`, so no declaration file is needed.
- Vite inlines assets under 4 KB as data URIs. The photos are far above that.

## D2. Format and size

One optimised WebP per photo, no `srcset`.

- WebP is supported by every browser the MVP targets and `cwebp` is available locally. AVIF is not worth a second encoder for two files.
- Dimensions match what the page requests today: co-living 1600 px wide, workspace 1200 px wide, both from the original with the same crop (`fit=crop`). Quality about 80, matching the current `q=80`.
- Budget: each file at most 250 KB, asserted by a test.
- `srcset` rejected: the co-living photo is a full-width band and the workspace photo a half-width column; two files with one size each is enough for an MVP landing and adds no markup. Revisit if a performance audit asks for it.

## D3. No visual change, no layout shift

- Keep `alt={t("home.coliving.image_alt")}` and `alt={t("home.workspace.image_alt")}`, `object-cover`, `h-64 md:h-[26rem]`, `aspect-[16/9]` and `loading="lazy"` exactly as they are. Both images are below the fold, so lazy loading stays.
- Add `width` and `height` equal to the exported file's pixel size. The existing height and aspect classes already reserve the box, so the attributes are a hint and do not alter the rendered size.

## D4. Guard against regressions

A Vitest source guard reads every `.ts` and `.tsx` file under `apps/web/src` with `import.meta.glob("/src/**/*.{ts,tsx}", { query: "?raw", eager: true })`, skips test files, and fails if one contains `images.unsplash.com`, `picsum.photos` or another `https://` image URL in an `src` position. A second test renders both sections and asserts the `src` is not absolute, `width` and `height` are set, and the alt text is unchanged. A third asserts the two files exist within the size budget.

## D5. Other references to remote image hosts

Searched `apps/web`, `packages` and `openspec` (excluding archive) for `unsplash`, `picsum`, `img-src` and `Content-Security-Policy`.

| Location                                                                                       | Host     | Action                                                           |
| ---------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------- |
| `apps/web/src/pages/home/CoLivingSection.tsx:32`                                               | Unsplash | Replaced by this change                                          |
| `apps/web/src/pages/home/WorkspaceSection.tsx:27`                                              | Unsplash | Replaced by this change                                          |
| `packages/db/prisma/seed.ts:125-128`                                                           | picsum   | Out of scope, development seed data                              |
| `apps/web/e2e/us-4.1-booking.spec.ts:14`                                                       | picsum   | Out of scope, mocked API payload                                 |
| `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/vercel.json`, `apps/web/DESIGN.md` | none     | No CSP or host allowlist exists, so nothing to tighten or loosen |

No Dockerfile or nginx config references an image host. A CSP `img-src` can be written later without these hosts.

## D6. Provenance record (to be completed in task 2.1)

| Field         | Co-living photo                 | Workspace photo                    |
| ------------- | ------------------------------- | ---------------------------------- |
| Unsplash id   | `photo-1560184897-ae75f418493e` | `photo-1497366216548-37526070297c` |
| File          | `coliving.webp`                 | `workspace.webp`                   |
| Photographer  | TO CONFIRM                      | TO CONFIRM                         |
| Photo page    | TO CONFIRM                      | TO CONFIRM                         |
| Licence       | Unsplash License (expected)     | Unsplash License (expected)        |
| Downloaded on | TO FILL                         | TO FILL                            |

The architect could not resolve the photo pages (`unsplash.com/photos/<id>` returned 404 for the legacy ids), so the photographer names are not asserted here. Attribution is not required by the licence, but it is recorded for provenance and as a courtesy.

## Open decisions for the human

1. Photographer, page URL and licence per photo: confirm in task 2.1 from the Unsplash photo pages (search by the legacy id, or by visual match). If a photo turns out to be Unsplash+ (not the free licence), or to show identifiable people without a clear release, stop and pick a replacement.
2. Whether to credit the photographers visibly. Default: no on-page credit, provenance in this file only.
