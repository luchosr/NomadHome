# platform — Delta for fix-layout-defects

## ADDED Requirements

### Requirement: Host bookings table wraps long unbroken strings

The host bookings page (`/host/upcoming`) table SHALL wrap the listing title and
the guest email each inside a width-capped box (a maximum width plus
`overflow-wrap: anywhere`, as on the admin tables), so that a long
unbroken string MUST NOT push any column outside the table container. The columns,
their text and the card layout MUST NOT change.

#### Scenario: Long unbroken title and email keep every column inside the table

- **GIVEN** a host with a booking whose listing title (about 100 characters) and guest email (about 120 characters) are unbroken, at a 1440 px viewport
- **WHEN** the table is inspected
- **THEN** every column, including Status and Amount, stays inside the table container with no horizontal scroll inside it
- **AND** the full title and email are shown, wrapped onto more than one line

### Requirement: Booking calendar uses the palette colours and is centred in the booking panel

The date range calendar in the booking panel of the listing detail page SHALL
render the palette colours in place of the date picker library defaults: ember for
the accent (range start and end fill, selected day border and month arrows),
stone for the range fill, and ink for the text of the range start, the range end
and today's date. The values MUST be set on the calendar root element, where the
library declares its own defaults. The calendar MUST be horizontally centred in
the panel body. Day cells MUST stay 40px wide with a 38px day button below `sm`
and 44px wide with a 42px day button from `sm` up, and the calendar MUST fit the
panel at a 360 px viewport. Date selection behaviour MUST NOT change.

#### Scenario: Selected range uses the palette

- **GIVEN** a guest on a loaded listing with a selected range of several nights
- **WHEN** the computed colours of the calendar are read
- **THEN** the range start and end day buttons have an ember background, an ember border and ink text
- **AND** the days between them have a stone background
- **AND** the month arrows are filled ember

#### Scenario: Today is ink

- **GIVEN** a guest on a loaded listing with no selected dates
- **WHEN** today's date in the calendar is inspected
- **THEN** its text resolves to the ink token

#### Scenario: Calendar is centred and fits the panel

- **GIVEN** a guest on a loaded listing at 360 px, at 767 px and at 1440 px
- **WHEN** the booking panel is inspected
- **THEN** the space left and right of the calendar inside the panel body differs by at most 1px
- **AND** the calendar is inside the panel and the document does not scroll horizontally

#### Scenario: Day cells keep their sizes

- **GIVEN** a guest on a loaded listing at 360 px and at 1440 px
- **WHEN** a day cell and its button are measured
- **THEN** they are 40px and 38px wide at 360 px, and 44px and 42px wide at 1440 px

## RENAMED Requirements

- FROM: `### Requirement: Admin lists are a flat table from sm up and flat cards below it`
- TO: `### Requirement: Admin lists are a flat table on wide viewports and flat cards on narrow ones`

## MODIFIED Requirements

### Requirement: Admin lists are a flat table on wide viewports and flat cards on narrow ones

The admin users and admin listings pages SHALL render the same rows in one of two
layouts chosen by viewport width. The users page MUST switch layouts at 640px (`sm`)
and the listings page at 768px (`md`). From its switch width up each MUST render a
flat table whose head row has a 2px ink bottom rule and bold ink headings and whose
body rows keep a 1px muted rule, with the primary cell in ink and the secondary
cells in muted ink. Below its switch width each MUST render every row as a flat card instead:
a `rounded-card` block with a 2px ink edge, no shadow and no ring. The users card
MUST hold the email (`break-all`, bold), the account status tag, a `dl` with the
roles and any other existing columns labelled with the existing `admin.users.*_col`
strings, and the action. The listings card MUST hold the title (`break-words`, in
a `min-w-0` column), the listing status tag, the listing type and city, the host
email (`break-all`) and the action, labelled with the existing
`admin.listings.*_col` strings. No new copy is added. The status and the
moderation action MUST be visible at 360px without any horizontal scrolling, and
the document MUST NOT scroll horizontally in either layout. Only one layout MUST
be exposed at a time: the users table container uses `hidden sm:block` and its card list `sm:hidden`,
the listings table container uses `hidden md:block` and its card list
`md:hidden`, so the inactive layout is `display: none` and out of the
accessibility tree and its text is never announced twice.

#### Scenario: Narrow cards show every field

- **GIVEN** an admin viewing users, one with a very long email, and listings, one with a very long title, at a 360 px viewport
- **WHEN** each page is inspected
- **THEN** each row is a visible card with a 2px ink border showing its identifying text, the status tag and the moderation action
- **AND** the table is not displayed and the document scroll width does not exceed the viewport width

#### Scenario: Table on a wide viewport

- **GIVEN** an admin viewing users or listings at a 1440 px viewport
- **WHEN** the page is inspected
- **THEN** the table is visible with a 2px ink bottom border on the head row and bold ink headings, and the cards are not displayed

#### Scenario: Only one layout is exposed

- **GIVEN** the admin users page and the admin listings page with rows
- **WHEN** their markup is inspected
- **THEN** the users table container has the classes `hidden` and `sm:block` and its card list the class `sm:hidden`
- **AND** the listings table container has the classes `hidden` and `md:block` and its card list the class `md:hidden`, so at any width exactly one of them is displayed and the other is out of the accessibility tree

#### Scenario: Listings show cards between 640px and 767px

- **GIVEN** an admin viewing listings, one with a very long unbroken title, at a 640 px and at a 767 px viewport
- **WHEN** the page is inspected
- **THEN** the cards are displayed with their moderation actions and the table is not displayed
- **AND** neither the document nor any element of the list scrolls horizontally

#### Scenario: Listings switch to the table at 768px

- **GIVEN** an admin viewing listings at a 768 px viewport
- **WHEN** the page is inspected
- **THEN** the table is displayed, the cards are not and the document does not scroll horizontally

#### Scenario: Users still switch at 640px

- **GIVEN** an admin viewing users at a 640 px viewport
- **WHEN** the page is inspected
- **THEN** the table is displayed and the cards are not

#### Scenario: Long unbroken strings keep every column inside the table

- **GIVEN** an admin viewing users with a very long unbroken email (about 120 characters) and listings with a very long unbroken title (about 100 characters), at a 1440 px viewport
- **WHEN** each table is inspected
- **THEN** every column, including Status and Actions, stays inside the table container with no horizontal scroll inside it
- **AND** the action button stays on one line
- **AND** the 3px focus ring of the last-column action is not clipped at the container's right edge

### Requirement: Moderation actions are 44px real buttons with a flat secondary edge

The admin moderation actions SHALL stay real `button` elements, in both layouts, with the same handlers,
labels and accessible names as before, and MUST be at least 44px tall. The only added
handler ignores Enter and Space key repeat, as required by the `admin` capability. While the
mutation is pending the action MUST be marked with `aria-disabled="true"` instead of
the native `disabled` attribute, under the same per-row pending condition. Disable MUST stay the
destructive variant, with the paper label on the danger fill. Re-enable MUST stay
the plain secondary variant, with no local override, so that it has a solid 2px
edge from `border-2` and no ring or box shadow. In the cards below `sm` each action MUST be full
width; the listings cards shown from `sm` up to `md` keep the action at its
intrinsic width. Each action MUST be one tab stop.

#### Scenario: Actions are 44px buttons

- **GIVEN** an admin viewing an active account and a disabled account, and a published and a disabled listing, at 1440 px and at 360 px
- **WHEN** the actions of the visible layout are inspected
- **THEN** each Disable and Re-enable is a `button` at least 44px tall and the card actions span the card width at 360 px

#### Scenario: Re-enable has a flat 2px edge

- **GIVEN** a disabled account or listing
- **WHEN** the Re-enable button is inspected
- **THEN** it carries the plain secondary variant classes with no `![box-shadow:none]` and its computed border width is 2px with no box shadow at rest

#### Scenario: Actions still fire the same mutations

- **GIVEN** an active account or published listing and a disabled one
- **WHEN** the admin presses Disable, and separately Re-enable
- **THEN** the same mutation runs with the same arguments and invalidates the same query keys as before this change

### Requirement: Admin screens are usable at 360 px, by keyboard and with reduced motion

The admin users and admin listings pages SHALL render without document-level
horizontal scrolling and without clipped content at a 360 px viewport in every
state, including long emails, listing titles and city names; the users list shows cards below 640 px and the
listings list below 768 px instead of a scrolling table. Keyboard focus order MUST follow the
visual order, every action MUST be one tab stop and MUST show the two-layer focus
ring, which MUST NOT be clipped by a panel. The restyle MUST NOT introduce
animation, and colour transitions MUST be neutralised under
`prefers-reduced-motion: reduce`.

#### Scenario: No horizontal overflow at 360 px

- **GIVEN** each admin page at 360 px width
- **WHEN** it is shown loaded with long strings, loading, empty and in error
- **THEN** the document scroll width does not exceed the viewport width

#### Scenario: Keyboard focus ring

- **GIVEN** the admin users page and the admin listings page with rows
- **WHEN** the user tabs through the page
- **THEN** each Disable and Re-enable is reached by exactly one tab stop and shows a 3px ink outline with a paper gap ring

#### Scenario: Reduced motion

- **GIVEN** a user with `prefers-reduced-motion: reduce`
- **WHEN** the admin pages load and are used
- **THEN** no element inside the page content animates and colour transitions complete without delay

### Requirement: Booking panel is a paper sign panel with an ember price band

The booking panel SHALL be a paper panel with a 2px ink edge, no shadow and a
radius of at most 4px, whose first element is an ember price band closed by a
2px ink rule and carrying the nightly price and the per-night unit in ink. The
price MUST use tabular numerals and weight 900. No control or input MUST sit on
the ember band. From the `md` breakpoint the panel MUST be sticky and MUST stay
clear of the navigation; below `md` it MUST be static and placed after the
listing content. The panel MUST NOT clip its focus ring or the date picker.
The `DateRangePicker`, the Book now action and the Log in to book action MUST
keep their existing behavior and conditions. The Book now and Log in to book
actions MUST keep their existing look; the look of the `DateRangePicker` is set by
the requirement "Booking calendar uses the palette colours and is centred in the
booking panel".

#### Scenario: Price band renders the approved colours

- **GIVEN** a loaded listing at a 1440 px viewport
- **WHEN** the booking panel is inspected
- **THEN** the panel has a 2px ink border, a paper background and no box shadow
- **AND** the band background resolves to `#E65F35` and has a 2px ink bottom border
- **AND** the price and the per-night unit resolve to the ink token

#### Scenario: Panel is sticky on desktop and last on mobile

- **GIVEN** a loaded listing
- **WHEN** viewed at 1440 px and scrolled, and at 360 px
- **THEN** at 1440 px the panel position is sticky and stays below the navigation while the content scrolls
- **AND** at 360 px the panel is static, sits below the description and amenities, and is inside the viewport

#### Scenario: Controls and role branches are unchanged

- **GIVEN** a guest with valid dates, a guest without dates, a host and a visitor
- **WHEN** the booking panel is rendered for each
- **THEN** the guest with valid dates sees Book now as a link to the booking URL with the dates
- **AND** the guest without dates sees a disabled Book now and the date picker
- **AND** the host sees neither Book now nor Log in to book
- **AND** the visitor sees Log in to book as a link to `/login`
