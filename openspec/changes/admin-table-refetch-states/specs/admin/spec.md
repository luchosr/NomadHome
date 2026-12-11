# admin — Delta for admin-table-refetch-states

## MODIFIED Requirements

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

## ADDED Requirements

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
