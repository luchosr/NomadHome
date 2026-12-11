# platform — Delta for bookings-use-state-panel

## MODIFIED Requirements

### Requirement: Work screen errors use one shared state panel

The system SHALL render the error and not-found panel of the admin users, admin
listings, edit listing, host listings, host bookings and my-bookings pages
through one shared `StatePanel` component in `apps/web/src/components/`, and
those pages MUST NOT define a local one. The panel markup, classes, roles and
text MUST be the same as before. The different panel variants of the booking
form, listing detail and email verification pages are not covered.

#### Scenario: Shared panel renders as before

- **GIVEN** a failed request on each of the six pages
- **WHEN** the page settles
- **THEN** exactly one `role="alert"` panel shows, with a 2px solid danger edge, the danger tint, an `aria-hidden` filled tile and one `h1` with the existing generic error text

#### Scenario: No local copy remains

- **GIVEN** the sources of the six pages
- **WHEN** they are read
- **THEN** each imports the shared `StatePanel` and none defines a function of that name or an inline copy of its markup
