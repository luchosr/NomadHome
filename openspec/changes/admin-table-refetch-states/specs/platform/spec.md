# platform — Delta for admin-table-refetch-states

## MODIFIED Requirements

### Requirement: Admin screen states are flat panels

The admin users and admin listings pages SHALL render their loading, empty and
error states with the existing strings and no new copy. The loading state MUST be
a flat skeleton (square blocks, no pill, no shadow) marked `aria-busy="true"` and
MUST have no `h1`. The empty state MUST be a dashed 2px ink edge paper panel
holding the existing empty text. The error state MUST be a panel inside the page
wrapper with `role="alert"`, a 2px solid danger edge, the danger tint fill and a
filled danger tile marked `aria-hidden`, and MUST contain exactly one `h1` with the
existing generic error string. Danger MUST NOT sit on an ember surface. The error
state MUST be selected only when the page has no loaded list; a failed refetch of
a loaded list is governed by the `admin` requirement "Admin lists stay on screen
when a refetch fails". The conditions that select the loading and empty states
MUST NOT change.

#### Scenario: Loading is flat

- **GIVEN** the users or listings request has not resolved
- **WHEN** the page renders
- **THEN** the skeleton container has `aria-busy="true"`, no `h1`, no `rounded-pill` block and no shadow

#### Scenario: Empty list

- **GIVEN** no users or no listings
- **WHEN** the page renders
- **THEN** the existing empty text shows in a panel with a 2px dashed ink border

#### Scenario: Error panel

- **GIVEN** the first users request fails, and separately the first listings request fails
- **WHEN** each page settles
- **THEN** exactly one element has `role="alert"` and it contains one `h1` with the existing generic error text
- **AND** the panel is inside the page wrapper with a 2px solid danger border, the danger tint background and an `aria-hidden` filled tile
