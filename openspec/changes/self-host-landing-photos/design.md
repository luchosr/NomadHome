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

## D6. Provenance record

The two photos originally hot-linked (`photo-1560184897-ae75f418493e`, `photo-1497366216548-37526070297c`) could not be traced to an Unsplash photo page (the legacy ids return 404 and the API needs a key), so they are replaced by new photos. This change visibly alters the landing imagery. A third candidate ("Tres hombres usando MacBooks", Austin Distel, https://unsplash.com/es/fotos/tres-hombres-usando-macbooks-_S7-KX8geL0) was considered and rejected because three people are clearly identifiable and no release is shown.

| Field         | Co-living photo                                                                      | Workspace photo                                                                                           |
| ------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| File          | `coliving.webp` (1600x1067)                                                          | `workspace.webp` (1200x801)                                                                               |
| Photographer  | Jonathan Borba (@jonathanborba)                                                      | Nastuh Abootalebi (@sunday_digital)                                                                       |
| Photo page    | https://unsplash.com/es/fotos/sofa-seccional-blanco-en-la-sala-de-estar-eyZwrNbaCto  | https://unsplash.com/es/fotos/foto-de-la-mesa-de-comedor-y-las-sillas-dentro-de-la-habitacion-eHD8Y1Znfpk |
| Published     | 19 Oct 2020                                                                          | 13 Jun 2017                                                                                               |
| Licence text  | "Uso gratuito bajo la Licencia Unsplash" (free Unsplash License, no Unsplash+ badge) | "Uso gratuito bajo la Licencia Unsplash" (free Unsplash License, no Unsplash+ badge)                      |
| CDN id        | `photo-1603111691889-364c9fc6d066`                                                   | `photo-1497366811353-6870744d04b2`                                                                        |
| People        | none                                                                                 | none                                                                                                      |
| Downloaded on | 2026-12-18                                                                           | 2026-12-18                                                                                                |

Files were downloaded as 2400 px JPEGs from `images.unsplash.com` (the official download link is behind a bot challenge) and encoded with `cwebp -q 80`, resized to the target width with the aspect ratio kept (the old URLs also kept the ratio, so no crop is applied; the on-page crop comes from `object-cover`, centre position, which frames both photos well at 1440 and 360 px). Attribution is not required by the licence; it is recorded for provenance.

## Open decisions for the human

1. Resolved: photographer, page, licence and people check done for the replacement photos (D6).
2. Whether to credit the photographers visibly. Default: no on-page credit, provenance in this file only.
