# Spec Delta

## REMOVED Requirements

### Requirement: Password reset by email is off in production
**Reason**: Password reset is now a supported feature. Email delivery exists, tokens are stored hashed, and the endpoints
are rate limited. The new `password-reset` capability replaces this requirement, including its rule that the client offers
"Forgot password?".
**Migration**: Configure the SMTP settings on the API host. Until they are set, the reset request answers that email is
temporarily unavailable (see `password-reset`) instead of 501, and the client shows that message.

## ADDED Requirements

### Requirement: Reset endpoints are rate limited
The forgot-password and reset-password endpoints SHALL be limited per client IP address more strictly than general
endpoints, and over-limit requests SHALL get HTTP 429 with the standard rate-limit code.

#### Scenario: Repeated reset requests
- **WHEN** one IP address sends more reset requests than the limit allows within its window
- **THEN** further requests get 429 until the window resets

### Requirement: Optional authentication on public reads
Public read endpoints that personalise their response (the posts list and single post) SHALL accept an optional access
token. A missing or malformed token SHALL be treated as anonymous. An expired token SHALL get 401 `TOKEN_EXPIRED`, so a
signed-in client refreshes and retries instead of silently receiving anonymous data.

#### Scenario: Anonymous feed
- **WHEN** the posts list is requested with no token
- **THEN** it responds 200 with `likedByMe` false on every post

#### Scenario: Malformed token on a public read
- **WHEN** the posts list is requested with a token that is not a valid token
- **THEN** it responds 200 as for an anonymous request

#### Scenario: Expired token on a public read
- **WHEN** the posts list is requested with an expired access token
- **THEN** it responds 401 with code `TOKEN_EXPIRED`, and the client refreshes and retries once
