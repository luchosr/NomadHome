# platform — Delta for self-host-landing-photos

## ADDED Requirements

### Requirement: Landing photographs are served from the application's own origin

The landing page SHALL serve every photograph it renders from files bundled with the web application. No file under `apps/web/src` MAY reference a third-party image host (for example `images.unsplash.com` or `picsum.photos`) for an image shown to visitors. Each landing photograph MUST carry intrinsic `width` and `height` attributes, keep its dictionary-provided alt text and be loaded lazily when it is below the first viewport. Moving a photograph to the application's origin MUST NOT change its rendered size, crop or alt text.

#### Scenario: Landing photos use local files

- **GIVEN** the landing page rendered with any search result data, including none
- **WHEN** the `src` of the co-living and workspace photographs is inspected
- **THEN** neither is an absolute `http` or `https` URL
- **AND** neither contains `unsplash` or `picsum`

#### Scenario: Photos reserve their space and keep their alt text

- **GIVEN** the landing page rendered
- **WHEN** the two photographs are inspected
- **THEN** each has numeric `width` and `height` attributes and `loading="lazy"`
- **AND** their alt texts equal `t("home.coliving.image_alt")` and `t("home.workspace.image_alt")`

#### Scenario: Source cannot hot-link a remote image host again

- **GIVEN** the non-test source files under `apps/web/src`
- **WHEN** they are scanned for remote image hosts
- **THEN** no file references `images.unsplash.com` or `picsum.photos`
