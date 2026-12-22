# admin — Delta for idempotent-user-disable

## MODIFIED Requirements

### Requirement: disable-user

The system SHALL allow an admin to disable a user account, preventing login, hiding their listings, and flagging their upcoming confirmed bookings. Disabling SHALL be idempotent: when the target user is already disabled, the request MUST succeed with HTTP 200 and the current user, and MUST NOT change `disabledAt`, revoke tokens, change listings, append an audit event or create booking flags. Whether the user is already disabled MUST be decided atomically with the disable inside the same database transaction, so that concurrent requests for the same user perform the disable cascade exactly once. Each real disable transition (a user going from enabled to disabled) MUST append exactly one `user_disabled` audit event. The cascade MUST NOT create a `BookingFlag` for a booking that already has a flag with the same reason.

#### Scenario: admin disables a user

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/users/:id/disable`
- **Then** the user's `disabledAt` is set, all their PUBLISHED/DRAFT listings are set to DISABLED, upcoming confirmed bookings where they are the guest receive a `GUEST_DISABLED` flag, and upcoming confirmed bookings where they are the host receive a `HOST_DISABLED` flag
- **And** I receive HTTP 200
- **And** exactly one `user_disabled` audit event exists for the user

#### Scenario: non-admin is rejected

- **Given** I am authenticated as a guest or host
- **When** I send `PATCH /admin/users/:id/disable`
- **Then** I receive HTTP 403

#### Scenario: Disabling an already-disabled user is a no-op

- **Given** I am authenticated as an admin and the target user was already disabled by an earlier request, with upcoming confirmed bookings flagged by that request
- **When** I send `PATCH /admin/users/:id/disable` again
- **Then** I receive HTTP 200 and the user with the `disabledAt` of the first request
- **AND** exactly one `user_disabled` audit event exists for the user
- **AND** exactly one `BookingFlag` exists per affected booking and reason
- **AND** no refresh token or listing is modified by the second request

#### Scenario: Concurrent disable requests perform the cascade once

- **Given** I am authenticated as an admin and the target user is enabled and has upcoming confirmed bookings
- **When** several `PATCH /admin/users/:id/disable` requests for that user run at the same time
- **Then** every request receives HTTP 200
- **AND** exactly one `user_disabled` audit event exists for the user
- **AND** exactly one `BookingFlag` exists per affected booking and reason

#### Scenario: Disabling again after a re-enable is a new transition

- **Given** I am authenticated as an admin and a user was disabled and then re-enabled
- **When** I send `PATCH /admin/users/:id/disable`
- **Then** I receive HTTP 200 and `disabledAt` holds the time of this second disable
- **AND** a second `user_disabled` audit event exists for the user, one per real disable
- **AND** a booking that already has a flag with the same reason does not receive another flag

#### Scenario: Unknown user is still not found

- **Given** I am authenticated as an admin
- **When** I send `PATCH /admin/users/:id/disable` for an id that does not exist
- **Then** I receive HTTP 404 with `USER_NOT_FOUND` and nothing is written
