# admin Specification

## Purpose

Role-guarded marketplace moderation behind `admin` routes in `apps/web/`: disable/re-enable users (with the three-flavor cascade — `HOST_DISABLED` for affected listings' bookings, `GUEST_DISABLED` for the disabled user's guest bookings, both in one transaction for dual-role users) and disable listings (with `LISTING_DISABLED` cascade). All admin endpoints require the `admin` role. Owns the `BookingFlag` aggregate.

## Requirements

### Requirement: Admin can disable a user

The system SHALL allow an authenticated admin to disable any user account. A disabled user MUST NOT be able to log in. Any listings owned by a disabled host MUST be transitioned to `Listing.status = DISABLED` (per `docs/data-model.md` §7.4 invariant 4), hiding them from guest-facing search and making them unbookable. Existing confirmed bookings tied to the disabled user (as guest or host) MUST be flagged for admin review.

Disabling MUST be reversible by an admin (re-enable). On re-enable, the user's login access is restored. Listings whose status was transitioned to `DISABLED` by the user-disable cascade SHALL revert to `Listing.status = DRAFT` — NOT to their pre-disable status, and NOT to `PUBLISHED`. The host MUST manually re-publish each listing before it appears in guest-facing search again. This matches `docs/data-model.md` §3.6 invariant ("re-enabling reverts to `DRAFT`, not `PUBLISHED`") and forces a manual safety check before previously-disabled content goes live.

#### Scenario: Admin disables a host with active listings and bookings

- **GIVEN** an authenticated admin
- **AND** a target user with role `host` who owns one or more `published` listings and has at least one `confirmed` future booking against those listings
- **WHEN** the admin disables the user
- **THEN** the target user can no longer obtain new access tokens via login
- **AND** each of the target user's listings is transitioned to `Listing.status = DISABLED`
- **AND** none of the target user's listings appear in guest-facing search
- **AND** the target user's listings cannot be booked
- **AND** the affected confirmed bookings are flagged for admin review with reason `HOST_DISABLED`

#### Scenario: Admin disables a guest with active bookings

- **GIVEN** an authenticated admin
- **AND** a target user whose roles are `guest` only (no host listings)
- **AND** the target user has one or more `confirmed` future bookings as the guest
- **WHEN** the admin disables the user
- **THEN** the target user can no longer obtain new access tokens via login
- **AND** each affected confirmed booking is flagged for admin review with reason `GUEST_DISABLED`
- **AND** the bookings remain in status `confirmed` (the admin decides whether to cancel and refund out-of-band, consistent with US-4.2 and US-5.3)
- **AND** no `HOST_DISABLED` rows are created because the target user owns no listings

#### Scenario: Admin disables a user who is both a host and a guest

- **GIVEN** an authenticated admin
- **AND** a target user with both `host` and `guest` roles who owns one or more `published` listings with at least one `confirmed` future booking AND has one or more `confirmed` future bookings as the guest on other listings
- **WHEN** the admin disables the user in a single transaction
- **THEN** the target user can no longer obtain new access tokens via login
- **AND** each of the target user's listings is transitioned to `Listing.status = DISABLED` and no longer appears in guest-facing search
- **AND** each affected booking on the target user's listings is flagged with reason `HOST_DISABLED`
- **AND** each affected booking where the target user is the guest is flagged with reason `GUEST_DISABLED`
- **AND** both sets of `BookingFlag` rows and the listing-status transitions occur in the same database transaction as the user-disable and refresh-token revocation (per `docs/data-model.md` §7.4 invariant 4)

#### Scenario: Admin re-enables a previously disabled user

- **GIVEN** a user previously disabled by an admin who owned one or more listings at the time of disable (now in status `DISABLED`)
- **WHEN** the admin re-enables the user
- **THEN** the user can log in again
- **AND** each listing whose status was transitioned to `DISABLED` by the original user-disable cascade reverts to `Listing.status = DRAFT`
- **AND** those listings do NOT appear in guest-facing search until the host manually re-publishes them
- **AND** listings that were already in `DRAFT` at the time of disable remain in `DRAFT` (the cascade transitioned only the non-DRAFT listings)
- **AND** `BookingFlag` rows produced by the original disable cascade are NOT auto-resolved by re-enable — the admin must explicitly resolve them (`BookingFlag.resolvedAt` set)

### Requirement: Admin can disable a listing

The system SHALL allow an authenticated admin to disable any listing. A disabled listing MUST NOT appear in search results and MUST NOT be bookable. Existing confirmed bookings on a disabled listing MUST remain visible to the affected host and guest with a notice and MUST be flagged for admin review.

#### Scenario: Admin disables a listing with future confirmed bookings

- **GIVEN** an authenticated admin
- **AND** a target listing in status `published` with at least one `confirmed` future booking
- **WHEN** the admin disables the listing
- **THEN** the listing no longer appears in guest-facing search
- **AND** new booking attempts against the listing are rejected
- **AND** existing confirmed bookings remain visible to the host and the guest with a notice that the listing was disabled
- **AND** those bookings are flagged for admin review with reason `LISTING_DISABLED`

### Requirement: Admin actions require the admin role

The system SHALL ensure that every admin operation (disable user, re-enable user, disable listing, record payout, view payouts dashboard, view flagged bookings) is reachable only to authenticated users with the `admin` role.

#### Scenario: Non-admin user attempts an admin operation

- **GIVEN** an authenticated user without the `admin` role
- **WHEN** the user calls any admin endpoint
- **THEN** the system returns HTTP 403
- **AND** no state change occurs

### Requirement: disable-user

The system SHALL allow an admin to disable a user account, preventing login, hiding their listings, and flagging their upcoming confirmed bookings.

#### Scenario: admin disables a user

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/users/:id/disable`
- **Then** the user's `disabledAt` is set, all their PUBLISHED/DRAFT listings are set to DISABLED, upcoming confirmed bookings where they are the guest receive a `GUEST_DISABLED` flag, and upcoming confirmed bookings where they are the host receive a `HOST_DISABLED` flag
- **And** I receive HTTP 200

#### Scenario: non-admin is rejected

- **Given** I am authenticated as a guest or host
- **When** I send `PATCH /admin/users/:id/disable`
- **Then** I receive HTTP 403

### Requirement: enable-user

The system SHALL allow an admin to re-enable a previously disabled user account.

#### Scenario: admin enables a user

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/users/:id/enable`
- **Then** the user's `disabledAt` is cleared and I receive HTTP 200

### Requirement: disable-listing

The system SHALL allow an admin to disable a listing, removing it from search and preventing new bookings.

#### Scenario: admin disables a listing

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/listings/:id/disable`
- **Then** the listing's `status` is set to `DISABLED` and `disabledAt` is set
- **And** I receive HTTP 200

### Requirement: enable-listing

The system SHALL allow an admin to re-enable a disabled listing. Re-enabling SHALL revert the listing to `DRAFT`, not `PUBLISHED` — matching the same invariant applied when a listing is re-enabled via the user-disable cascade (see capability overview) and `docs/data-model.md` §3.6. The host MUST manually re-publish the listing before it appears in guest-facing search again.

#### Scenario: admin enables a listing

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/listings/:id/enable`
- **Then** the listing's `status` is set to `DRAFT` and `disabledAt` is cleared
- **And** I receive HTTP 200

### Requirement: Admin users and listings pages show pending and error feedback on moderation actions

The admin users page and the admin listings page SHALL track one in-flight moderation action per page with a `pendingId`. An action is in flight from its activation until its request fails or, when the request succeeds, until the list refetch that follows it has settled (succeeded or failed) or has been paused because the browser is offline. While an action is in flight, the action button of the matching row MUST carry `aria-disabled="true"` and MUST NOT carry the native `disabled` attribute, so that it stays focusable; the page MUST ignore further activations (click, Enter or Space) so the same action cannot be submitted twice. At any other time the button MUST NOT carry `aria-disabled="true"`. When a disable or enable request fails, the page SHALL show a visible error produced by `getDisplayMessage` and rendered through `ServerErrorAlert`, and the row button MUST no longer carry `aria-disabled="true"`. That action error MUST be cleared when the next action starts. A refetch failure after a successful request MUST NOT be reported as a failure of the action. On success the same list query MUST be invalidated as before.

#### Scenario: Row button is aria-disabled while the request is in flight

- **Given** an admin on the users page (or the listings page) with a pending-free list
- **When** they click Disable (or Re-enable) on a row and the request has not resolved
- **Then** that row's action button has `aria-disabled="true"` and no `disabled` attribute
- **And** a second click, Enter or Space does not send a second request

#### Scenario: Row button stays aria-disabled until the list is refetched

- **Given** an admin on the users page, and separately the listings page
- **When** a Disable or Re-enable request has succeeded and the list refetch has not resolved
- **Then** that row's action button still has `aria-disabled="true"`
- **And** a click, Enter or Space sends no request
- **And** when the refetch resolves, the row shows the new status and the opposite action without `aria-disabled="true"`

#### Scenario: Failed action is visible and retryable

- **Given** an admin clicks Disable on a row and the request fails
- **When** the request settles
- **Then** an alert with the display message for that error is visible
- **And** the row's action button no longer has `aria-disabled="true"`

#### Scenario: Error clears on the next action

- **Given** a failed action left an error visible
- **When** the admin starts another action
- **Then** the previous error is no longer shown while the new request is in flight

#### Scenario: Successful action refetches the list

- **Given** an admin clicks Disable or Re-enable on a row
- **When** the request succeeds and the list refetch succeeds
- **Then** the list is refetched and the row's button does not have `aria-disabled="true"`

### Requirement: Admin moderation actions work from the keyboard

The Disable and Re-enable actions on the admin users page and the admin listings page SHALL be operable with the keyboard alone: with an action button focused, pressing Enter and pressing Space MUST each trigger the same request as a click, exactly once per press.

#### Scenario: Keyboard activation on the users page

- **Given** an admin on the users page with the Disable button of an active user focused, and separately with the Re-enable button of a disabled user focused
- **When** they press Enter, and separately Space
- **Then** exactly one `PATCH /admin/users/:id/disable` (or `/enable`) request is sent
- **And** the refetched list shows the opposite action for that user

#### Scenario: Keyboard activation on the listings page

- **Given** an admin on the listings page with the Disable button of a published listing focused, and separately with the Re-enable button of a disabled listing focused
- **When** they press Enter, and separately Space
- **Then** exactly one `PATCH /admin/listings/:id/disable` (or `/enable`) request is sent
- **And** the refetched list shows the opposite action for that listing

### Requirement: Admin moderation actions keep keyboard focus

When a Disable or Re-enable button on the admin users page or the admin listings page is activated, keyboard focus SHALL stay on that button while the action is in flight, after it succeeds and after it fails, in the table layout and in the card layout. After a success followed by a successful refetch the same `button` element MUST remain mounted and show the opposite action; after a success followed by a failed refetch the same element MUST remain mounted with its previous label. In every case focus MUST NOT move to the document body and the page MUST NOT move focus programmatically.

#### Scenario: Focus stays while the request is pending

- **GIVEN** an admin on the users page, and separately the listings page, at 1280 px and at 360 px, with a Disable or Re-enable button focused
- **WHEN** they press Enter, and separately Space, and the request has not resolved
- **THEN** that button is still the focused element
- **AND** pressing Enter or Space again sends no second request

#### Scenario: Focus stays after success

- **GIVEN** a focused Disable button, and separately a focused Re-enable button, in either layout
- **WHEN** the request succeeds and the list is refetched
- **THEN** the same `button` element is still focused and shows the opposite action

#### Scenario: Focus stays after failure

- **GIVEN** a focused action button in either layout
- **WHEN** the request fails and the error alert is shown
- **THEN** that button is still focused, keeps its label and does not have `aria-disabled="true"`

#### Scenario: Focus stays when the refetch fails

- **GIVEN** a focused action button in either layout
- **WHEN** the request succeeds and the list refetch fails
- **THEN** the same `button` element is still focused, keeps its label and does not have `aria-disabled="true"`

### Requirement: Admin moderation actions ignore key repeat

The Disable and Re-enable buttons on the admin users page and the admin listings page SHALL ignore repeated `keydown` events (`event.repeat`) for Enter and Space, so that holding a key triggers at most one request and never toggles the account or listing back and forth. A single Enter or Space press MUST keep working, and repeated `keydown` events of other keys (such as Tab) MUST NOT be cancelled.

#### Scenario: Holding Enter does not toggle repeatedly

- **GIVEN** an admin on the users page, and separately the listings page, with a Disable or Re-enable button focused
- **WHEN** they hold Enter, the request succeeds, the button shows the opposite action and further repeated `keydown` events arrive
- **THEN** only the one request of the first press has been sent
- **AND** the button still shows the opposite action and is still focused

#### Scenario: A new press still works

- **GIVEN** the key was released after the previous scenario
- **WHEN** the admin presses Enter, and separately Space, once
- **THEN** exactly one request for the shown action is sent

#### Scenario: Repeat of other keys is not cancelled

- **GIVEN** a focused moderation button
- **WHEN** it receives a repeated Tab `keydown`
- **THEN** the default action is not prevented

### Requirement: Admin lists stay on screen when a refetch fails

When the admin users page or the admin listings page has loaded its list and a later refetch of that list fails, the page SHALL keep the heading and the last loaded list and MUST NOT show the full-page error panel. It MUST show the existing `error.generic.unexpected` string through `ServerErrorAlert`, above the list. If an action error is also present, only the action error MUST be shown. The refetch alert MUST be removed once a later refetch succeeds. When the page has no loaded list and the request fails, it MUST show the error panel as before.

#### Scenario: Failed refetch keeps the list

- **GIVEN** an admin with the users list, and separately the listings list, loaded
- **WHEN** a background refetch of that list fails
- **THEN** the same rows are still shown
- **AND** exactly one alert holds the generic error text and it contains no `h1`
- **AND** the page keeps its own `h1`

#### Scenario: Alert clears after a later successful refetch

- **GIVEN** the alert of a failed refetch is shown
- **WHEN** a later refetch succeeds
- **THEN** the alert is removed and the list shows the new data

#### Scenario: First load failure still shows the panel

- **GIVEN** no list has been loaded
- **WHEN** the list request fails
- **THEN** the full-page error panel is shown and no list is rendered
