# auth-session Specification

## Purpose

Defines how user sessions are issued, kept alive, refreshed and ended, covering both the API's token rules and the
web client's handling of token expiry, refresh failure and logout.

## Requirements

### Requirement: Configurable token lifetimes
The API SHALL issue access and refresh tokens whose lifetimes come from configuration. The stored refresh-token record
MUST expire at the same time as the refresh token itself. Defaults SHALL be 15 minutes for access tokens and 7 days
for refresh tokens.

#### Scenario: Refresh token expiry matches configuration
- **GIVEN** the refresh token lifetime is configured as 7 days
- **WHEN** a user logs in
- **THEN** the returned refresh token and its stored record both expire 7 days after issue

#### Scenario: Defaults apply when unset
- **WHEN** no token lifetimes are configured
- **THEN** access tokens expire after 15 minutes and refresh tokens after 7 days

### Requirement: Expired access token is distinguishable
The API SHALL respond to a request carrying an expired access token with HTTP 401 and the error code `TOKEN_EXPIRED`.
Other authentication failures MUST use different codes, and validation errors MUST NOT use 401.

#### Scenario: Expired token
- **WHEN** a request carries an expired access token
- **THEN** the API responds 401 with code `TOKEN_EXPIRED`

#### Scenario: Validation error is not an auth error
- **WHEN** an authenticated user submits an empty comment
- **THEN** the API responds 400 and the client does not attempt a token refresh

### Requirement: Client refreshes only on expiry
The web client SHALL attempt a token refresh only when a request fails with 401 and code `TOKEN_EXPIRED`, and SHALL
retry the original request once with the new access token.

#### Scenario: Transparent refresh
- **GIVEN** the user's access token has expired but the refresh token is valid
- **WHEN** the user likes a post
- **THEN** the client refreshes the tokens, retries the like once, and the like succeeds without the user noticing

#### Scenario: Wrong current password does not refresh
- **WHEN** a password change fails with 400 "Current password is incorrect"
- **THEN** no refresh request is sent and the error is shown to the user

### Requirement: Single refresh for concurrent requests
When several requests fail with `TOKEN_EXPIRED` at the same time, the client SHALL send exactly one refresh request and
SHALL retry all waiting requests with its result.

#### Scenario: Parallel requests during expiry
- **GIVEN** the access token has expired
- **WHEN** three API requests fail with `TOKEN_EXPIRED` at nearly the same moment
- **THEN** exactly one refresh request is sent and all three requests are retried with the new access token

### Requirement: Failed refresh ends the session
If a refresh fails, the client SHALL clear only its stored session and SHALL send the user to the login page. It MUST
NOT keep showing protected pages with unusable tokens.

#### Scenario: Refresh token expired
- **GIVEN** the refresh token has expired
- **WHEN** any authenticated request fails with `TOKEN_EXPIRED`
- **THEN** the stored session is removed, other locally stored data is kept, and the user sees the login page

### Requirement: Logout revokes the session on the server
Logging out SHALL call the API logout endpoint with the current refresh token before clearing the local session. After
logout, that refresh token MUST be rejected by the refresh endpoint.

#### Scenario: Refresh after logout
- **GIVEN** a user has logged out
- **WHEN** anyone submits the refresh token from that session to the refresh endpoint
- **THEN** the API responds 401

#### Scenario: Logout while offline
- **WHEN** the logout request to the API fails
- **THEN** the client still clears the local session and shows the login page
