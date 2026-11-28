# platform — Delta for label-listing-photos

## ADDED Requirements

### Requirement: Listing photos have numbered text alternatives

On the listing detail page the primary photo SHALL keep the listing title as its
alt text. Each thumbnail MUST have the alt text `Photo N`, where N is its 1-based
place in the gallery sorted by position (the primary photo is place 1, so the
first thumbnail is `Photo 2`), not its stored position value. Thumbnails MUST NOT
be `aria-hidden` and MUST remain non-interactive. The host photos card SHALL keep
its `Photo N` alt text, numbered from 1 in display order. On both screens the word
`Photo` MUST come from the dictionary key `listings.photo.label` through `t()`.

#### Scenario: Thumbnails are numbered by place in the sorted gallery

- **GIVEN** a listing titled "Sunny Lisbon Apartment" whose three photos arrive unordered with stored positions 7, 0 and 3
- **WHEN** the listing detail page is rendered
- **THEN** the position 0 photo is the primary photo with alt "Sunny Lisbon Apartment"
- **AND** the position 3 thumbnail has alt "Photo 2" and the position 7 thumbnail has alt "Photo 3"
- **AND** neither thumbnail has `aria-hidden`

#### Scenario: Named thumbnails stay non-interactive

- **GIVEN** a listing with three photos
- **WHEN** the thumbnails are inspected
- **THEN** none is a link or a button, is inside one, or is focusable

#### Scenario: Host photo names come from the dictionary

- **GIVEN** a host listing with two photos
- **WHEN** the photos card is rendered
- **THEN** the photos have alt "Photo 1" and "Photo 2"
- **AND** the word is read from `listings.photo.label`, with no literal in the component

## MODIFIED Requirements

### Requirement: Host restyle changes no behavior

The restyle of the host screens SHALL NOT change routes, API calls, query keys,
mutations, handlers, request payloads, validation, publish rules, uploads, status
logic, the set of `t()` keys, the text of any existing string, the API client or
`Modal`. No data, schema or backend file MUST change. The follow-ups (shared
state panel, shared booking status tag, `Badge` pill and listing photo treatment)
MUST be recorded; the `Link > Button` in `EmptyState` and the secondary button
override are closed by the single-anchor and `buttonVariants` requirements, and
the hard-coded photo alt is closed by the numbered photo alt requirement. None of
the three MUST be recorded as open.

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
- **THEN** they list the shared state panel, the shared booking status tag, the `Badge` pill and listing photos (#121)
- **AND** the nested link and button issue, the secondary override (#138) and the hard-coded photo alt are not listed as open
