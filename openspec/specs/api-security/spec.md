# api-security Specification

## Purpose

Sets the baseline protections the API needs to run on the public internet: required secrets, allowed origins, rate
limits, security headers, and turning off endpoints that can't work safely in production.

## Requirements

### Requirement: Secrets are required
The API SHALL refuse to start in production if any required secret is missing. The required secrets are the access
token secret, the refresh token secret, the database connection string and the media-store credentials. The code MUST
NOT contain fallback secret values.

#### Scenario: Missing JWT secret
- **WHEN** the API starts in production without an access token secret configured
- **THEN** it exits with an error naming the missing setting, and does not accept requests

### Requirement: Allowed origins
The API SHALL accept cross-origin browser requests only from configured origins: the deployed frontend, plus local
development origins when not in production.

#### Scenario: Request from the deployed frontend
- **WHEN** the deployed frontend calls the API
- **THEN** the browser allows the response

#### Scenario: Request from an unknown site
- **WHEN** a page on another origin calls the API from a browser
- **THEN** the response carries no permission for that origin, and the browser blocks it

### Requirement: Rate limiting
The API SHALL limit requests per client IP address. Login, signup and token refresh MUST have a stricter limit than
other endpoints. Over-limit requests SHALL get HTTP 429. Limits MUST count the real client address when running
behind the host's proxy.

#### Scenario: Repeated login attempts
- **WHEN** one IP address sends more login attempts than the authentication limit allows within its window
- **THEN** further attempts get 429 until the window resets

#### Scenario: Different visitors
- **WHEN** two visitors behind the host's proxy use the app at the same time
- **THEN** each is counted separately

### Requirement: Security headers
API responses SHALL include standard security headers: content type sniffing disabled, framing denied and strict
transport security.

#### Scenario: Header check
- **WHEN** any API endpoint responds
- **THEN** the response includes the standard security headers

### Requirement: Password reset by email is off in production
The forgot-password and reset-password endpoints SHALL respond 501 in production, and reset tokens MUST NOT be written
to logs. The client SHALL NOT offer a "forgot password" option.

#### Scenario: Forgot-password in production
- **WHEN** someone calls the forgot-password endpoint in production
- **THEN** the API responds 501 and no reset token is created or logged

### Requirement: Errors don't leak internals
Error responses SHALL contain only a message and, where relevant, an error code. They MUST NOT contain stack traces or
database details. An upload or request body over the size limit SHALL get 413 instead of 500.

#### Scenario: Oversized JSON body
- **WHEN** a client sends a request body larger than the configured limit
- **THEN** the API responds 413 with a short message
