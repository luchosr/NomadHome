# platform — Delta for share-status-components

## ADDED Requirements

### Requirement: Work screen errors use one shared state panel

The system SHALL render the error and not-found panel of the admin users, admin
listings, edit listing, host listings and host bookings pages through one shared
`StatePanel` component in `apps/web/src/components/`, and those pages MUST NOT
define a local one. The panel markup, classes, roles and text MUST be the same
as before. The different panel variants of the booking form, listing detail and
email verification pages are not covered.

#### Scenario: Shared panel renders as before

- **GIVEN** a failed request on each of the five pages
- **WHEN** the page settles
- **THEN** exactly one `role="alert"` panel shows, with a 2px solid danger edge, the danger tint, an `aria-hidden` filled tile and one `h1` with the existing generic error text

#### Scenario: No local copy remains

- **GIVEN** the sources of the five pages
- **WHEN** they are read
- **THEN** each imports the shared `StatePanel` and none defines a function of that name

### Requirement: Booking status uses one shared tag component

The system SHALL render the booking status of the my-bookings and host bookings
pages through one shared `BookingStatusTag` component in
`apps/web/src/components/`, and those pages MUST NOT define a local status tag,
shape map or status label helper. Its markup, classes, shapes and
`booking.dashboard.status_*` labels MUST be the same as before.

#### Scenario: Shared tag keeps shape and text

- **GIVEN** one booking in each status
- **WHEN** the tag is rendered
- **THEN** pending has a dashed edge, confirmed a solid ink edge, cancelled a solid muted edge with `line-through` text and completed a solid ink edge with an `aria-hidden` marker, each with its existing label

#### Scenario: Both pages use the shared tag

- **GIVEN** the sources of the my-bookings and host bookings pages
- **WHEN** they are read
- **THEN** each imports `BookingStatusTag` and neither defines `StatusTag`, `TAG_SHAPE` or `statusLabel`

### Requirement: Listing card type tag keeps its look without the Badge primitive

The search result card SHALL render its listing type tag as a local `span`. It
MUST NOT import `Badge`. The computed look MUST be the same as before: pinned to
the top-left corner of the photo, a 4px radius on all corners, a 2px solid ink
edge on the bottom and right only, ember fill, bold 12px ink text and 4px by
12px padding. `Badge` MUST stay exported by `packages/ui`.

#### Scenario: Computed style is unchanged

- **GIVEN** a search result card
- **WHEN** the computed style of the type tag is read
- **THEN** it has a 4px radius, no top or left border, a 2px solid ink bottom and right border, an ember background and ink text

#### Scenario: Card no longer uses Badge

- **GIVEN** the `ListingCard` source and the `packages/ui` entry point
- **WHEN** they are read
- **THEN** `ListingCard` does not import `Badge` and the entry point still exports it

## MODIFIED Requirements

### Requirement: Booking and payment restyle changes no behavior

The restyle of the booking and payment screens SHALL NOT change routes, API
calls, query keys, retry behaviour, request payloads, the checkout redirect, the
payment sync and polling interval and timeout, the cancellable rule, the
existing `t()` keys, the text of any existing string or the API client. The
success page status rendering after the timeout and when `bookingId` is missing
is governed by the requirement "Booking success page is a sign panel", and
Complete payment error feedback by the `booking` capability. New keys MAY be
added to `booking.ui`; no existing key or value MUST change. No data, schema or
backend file MUST change. The modal accessibility gaps (focus trap, initial
focus and restore, ESC, backdrop close, scroll lock) are closed by the
requirement "Modal is a keyboard-operable modal dialog" and MUST NOT be recorded
as open follow-ups. The `Badge` pill follow-up is closed by the requirement
"Listing card type tag keeps its look without the Badge primitive" and MUST NOT
be recorded as open.

#### Scenario: Payment and booking behavior is unchanged

- **GIVEN** a guest on the booking form with valid dates
- **WHEN** they press Pay now
- **THEN** the booking is created, checkout is requested and the browser is sent to the returned URL, with the same payloads as before
- **AND** the success page polls and syncs on the same interval and timeout as before

#### Scenario: Existing dictionary entries are unchanged

- **GIVEN** the English dictionary before and after this change
- **WHEN** the existing `booking.ui`, `booking.dashboard`, `listings.error.not_found`, `error.generic.unexpected`, `common.loading`, `common.submitting` and `common.action.close` keys are compared
- **THEN** their keys and values are identical
- **AND** any added `booking.ui` key is new

#### Scenario: No backend or client change

- **GIVEN** the change diff against `origin/main`
- **WHEN** the changed paths are listed
- **THEN** none is under `apps/api/`, `packages/db/` or `apps/web/src/api/`

#### Scenario: Follow-ups are recorded

- **GIVEN** the change design and the pull request description
- **WHEN** they are read
- **THEN** they list the copy defect follow-ups
- **AND** the nested link and button issue is closed by the single-anchor requirement and the modal accessibility gaps are closed by the modal dialog requirement, and neither those two nor the `Badge` pill is listed as open

### Requirement: Host bookings page is a flat table from sm up and flat cards below it, with shape-coded booking status

The host bookings page (`/host/upcoming`) SHALL render exactly one `h1` in black
ink and the same bookings in one of two layouts chosen by viewport width. From
640px (`sm`) up it MUST render a flat table whose head row has a 2px ink bottom
rule and bold ink headings, whose body rows keep a 1px muted rule, and whose
amount cells use tabular figures. Below 640px it MUST render each booking as a
flat card instead: a `rounded-card` block with a 2px ink edge, no shadow and no
ring, holding the listing title (`break-words`, in a `min-w-0` column), the
shape-coded status tag, the check-in and check-out dates, the guest email
(`break-all`) and the amount, each labelled with the existing
`host.bookings.*_col` strings so no new copy is added. The status MUST therefore
be visible at 360px without any horizontal scrolling, and the document MUST NOT
scroll horizontally in either layout. Only one layout MUST be exposed at a time:
the table container uses `hidden sm:block` and the card list `sm:hidden`, so the
inactive layout is `display: none` and out of the accessibility tree and its
text is never announced twice. Date and amount formatting MUST NOT change. The
booking status MUST render in the shared `BookingStatusTag`, used by both
layouts, that carries the status by shape and text with the unchanged
`booking.dashboard.status_*` strings: pending dashed ink edge, confirmed solid
ink edge, cancelled solid muted edge with struck-through text, completed solid
ink edge with a filled marker. The tag MUST NOT be a pill. With no bookings the
page MUST render the unchanged `EmptyState` with the same props.

#### Scenario: Cards below sm show every field

- **GIVEN** a host with bookings, one with a very long guest email, at a 360 px viewport
- **WHEN** the page is inspected
- **THEN** each booking is a visible card with a 2px ink border showing the listing title, the status tag, both dates, the guest email and the amount
- **AND** the table is not displayed and the document scroll width does not exceed the viewport width

#### Scenario: Table from sm up

- **GIVEN** a host with bookings at a 1440 px viewport
- **WHEN** the page is inspected
- **THEN** the table is visible with a 2px ink bottom border on the head row and bold ink headings, and the cards are not displayed

#### Scenario: Only one layout is exposed

- **GIVEN** the host bookings page with bookings
- **WHEN** its markup is inspected
- **THEN** the table container has the classes `hidden` and `sm:block` and the card list has the class `sm:hidden`, so at any width exactly one of them is displayed and the other is out of the accessibility tree

#### Scenario: Booking status is carried by shape

- **GIVEN** one booking in each status
- **WHEN** the status tags of the visible layout are inspected
- **THEN** pending has a dashed border, confirmed a solid ink border, cancelled a solid muted border with `line-through` text and completed a solid ink border with a filled marker
- **AND** each tag's text equals the existing label and none has a pill radius

#### Scenario: Empty list

- **GIVEN** a host with no bookings
- **WHEN** the page renders
- **THEN** the existing empty state shows its existing message and link through the unchanged `EmptyState`

### Requirement: Host restyle changes no behavior

The restyle of the host screens SHALL NOT change routes, API calls, query keys,
mutations, handlers, request payloads, validation, publish rules, uploads,
status logic, the set of `t()` keys, the text of any existing string, the API
client or `Modal`. No data, schema or backend file MUST change. The listing
photo treatment follow-up MUST be recorded. The shared state panel, shared
booking status tag and `Badge` pill follow-ups are closed by their own
requirements; the `Link > Button` in `EmptyState` and the secondary button
override are closed by the single-anchor and `buttonVariants` requirements, and
the hard-coded photo alt is closed by the numbered photo alt requirement. None
of these closed items MUST be recorded as open.

#### Scenario: Host flows are unchanged

- **GIVEN** a host creating a listing, publishing it, blocking a date range and becoming a host
- **WHEN** each flow is completed
- **THEN** the same requests with the same payloads are sent and the same redirects happen as before this change

#### Scenario: Dictionary is unchanged

- **GIVEN** the English dictionary before and after this change
- **WHEN** the `host.listings`, `host.bookings`, `host.photos`, `host.availability`, `identity.become_host`, `booking.dashboard.status_*` and `error.generic.unexpected` keys are compared
- **THEN** their keys and values are identical

#### Scenario: No backend, client or shared change

- **GIVEN** the change diff against `origin/main`
- **WHEN** the changed paths are listed
- **THEN** none is under `apps/api/`, `packages/db/`, `packages/shared/` or `apps/web/src/api/`

#### Scenario: Follow-ups are recorded

- **GIVEN** the change design and the pull request description
- **WHEN** they are read
- **THEN** they list listing photos (#121)
- **AND** the nested link and button issue, the secondary override (#138), the hard-coded photo alt, the shared state panel, the shared booking status tag and the `Badge` pill are not listed as open

### Requirement: Admin restyle changes no behavior

The restyle of the admin screens SHALL NOT change routes, the `RoleGuard`
`admin` condition, API calls, query keys, mutations and their invalidation,
accessible names, the existing `t()` keys, the text of any existing string, the
API client or `Badge`. The Disable and Re-enable handlers and `disabled`
conditions are extended by the `admin` capability requirement "Admin users and
listings pages show pending and error feedback on moderation actions" (per-row
pending state, marked with `aria-disabled` so the button keeps focus, and
visible failure feedback); Together with the key-repeat guard of the `admin`
requirement "Admin moderation actions ignore key repeat", these are the only
handler and disabled-state changes. No data, schema or backend file MUST change.
The moderation behavior of the `admin` capability is consumed unchanged. The
per-row accessible names follow-up MUST be recorded. The shared state panel,
shared booking status tag and `Badge` pill follow-ups are closed by their own
requirements and MUST NOT be recorded as open; the secondary button override is
closed by the `buttonVariants` requirements and MUST NOT be recorded as open,
and the missing mutation error handling is closed by the `admin` requirement
above and MUST NOT be recorded as open.

#### Scenario: Admin flows are unchanged

- **GIVEN** an admin disabling and re-enabling an account and a listing
- **WHEN** each action is completed
- **THEN** the same requests with the same arguments are sent and the same queries are invalidated as before this change

#### Scenario: Dictionary is unchanged

- **GIVEN** the English dictionary before and after this change
- **WHEN** the `admin.users`, `admin.listings`, `host.listings.status_*` and `error.generic.unexpected` keys are compared
- **THEN** their keys and values are identical

#### Scenario: No backend or client change

- **GIVEN** the change diff against `origin/main`
- **WHEN** the changed paths are listed
- **THEN** none is under `apps/api/`, `packages/db/` or `apps/web/src/api/`

#### Scenario: Follow-ups are recorded

- **GIVEN** the change design and the pull request description
- **WHEN** they are read
- **THEN** they list the per-row accessible names
- **AND** `FLAT_SECONDARY`, the missing mutation error handling, the shared state panel and status tag and the `Badge` pill are not listed as open
