# password-reset Specification

## Purpose

Lets a user who forgot their password regain access by email, without revealing which emails are registered and
without leaving old sessions or reusable links behind.

## Requirements

### Requirement: Forgot password entry point
The login page SHALL offer a "Forgot password?" link that opens a request screen asking for the account email. The
link MUST be available in production.

#### Scenario: Open the request screen
- **WHEN** a visitor presses "Forgot password?" on the login page
- **THEN** they see a screen with an email field, a submit button and a link back to login

### Requirement: Reset email is sent for registered accounts
When a reset is requested for a registered email, the system SHALL email a single-use reset link that expires after one
hour. Requesting again SHALL invalidate earlier unused links for that account.

#### Scenario: Registered email
- **GIVEN** a user is registered with `a@example.com`
- **WHEN** a reset is requested for `a@example.com`
- **THEN** one email with a reset link is sent to that address, and the link works for one hour

#### Scenario: Second request
- **WHEN** a second reset is requested before the first link is used
- **THEN** the first link no longer works and the second does

### Requirement: No account enumeration
The reset request SHALL give the same visible response and a similar response time whether or not the email is
registered. It MUST NOT reveal whether an account exists.

#### Scenario: Unknown email
- **WHEN** a reset is requested for an email that is not registered
- **THEN** the screen shows the same "If that email is registered, a reset link is on its way" message as for a registered email, and no email is sent

### Requirement: Set a new password from the link
Opening a valid reset link SHALL show a form for a new password and its confirmation. Submitting valid values SHALL
change the password, consume the link and send the user to the login page with a confirmation message. The password rules
SHALL match those for signup and password change (at least 6 characters).

#### Scenario: Successful reset
- **WHEN** the user opens a valid link, enters a matching 8-character password and submits
- **THEN** the password changes, the link can no longer be used, and the login page says the password was updated

#### Scenario: Passwords do not match
- **WHEN** the two entries differ
- **THEN** the form shows an error and nothing is sent

#### Scenario: Password too short
- **WHEN** the new password has fewer than 6 characters
- **THEN** the form shows the rule and nothing is sent

### Requirement: Invalid or used links are rejected clearly
An expired, already used or malformed reset link SHALL show a message that the link is no longer valid, with a way to
request a new one.

#### Scenario: Reused link
- **GIVEN** a reset link has already been used
- **WHEN** someone opens it again
- **THEN** the page says the link is no longer valid and offers "Request a new link"

### Requirement: Reset ends existing sessions
A successful reset SHALL end every existing session of that account, so a refresh token issued before the reset is
rejected afterward.

#### Scenario: Stolen session
- **GIVEN** someone holds a refresh token for the account from before the reset
- **WHEN** the owner completes a password reset
- **THEN** refreshing with the old token fails with 401

### Requirement: Reset tokens are stored hashed
The system SHALL store only a hash of each reset token. The plain token MUST appear only in the emailed link and MUST NOT
be written to logs in production.

#### Scenario: Database read
- **WHEN** the stored reset records are inspected
- **THEN** no stored value can be used directly as a reset link

### Requirement: Reset requests are rate limited
Reset requests and reset submissions SHALL be rate limited per client address more strictly than general endpoints, and
requests for one email SHALL be limited so an inbox cannot be flooded.

#### Scenario: Flooding one inbox
- **WHEN** more than three reset emails are requested for one address within an hour
- **THEN** further requests get the same visible response but send no additional email

### Requirement: Demo account cannot be reset
Reset requests for the shared demo account SHALL behave as for an unknown email: the same response and no email. The demo
password MUST stay unchanged.

#### Scenario: Demo email
- **WHEN** a reset is requested for the demo account's email
- **THEN** the visible response is the same, no email is sent, and the demo login keeps working

### Requirement: Email unavailable is reported honestly
If the system cannot send email (not configured, or the provider fails), the request SHALL tell the user the service is
temporarily unavailable and to try later. It MUST NOT claim an email was sent.

#### Scenario: Provider outage
- **WHEN** the email provider rejects the message
- **THEN** the screen says reset email is temporarily unavailable, and the failure is logged without the token

### Requirement: Reset email content
The reset email SHALL state the app name, that a reset was requested, the expiry, a button and a plain-text link, and
that the message can be ignored if the user did not ask. It MUST link to the deployed web app.

#### Scenario: Reading the email
- **WHEN** the user opens the email
- **THEN** it contains a link to the web app's reset page with the token, the one-hour expiry, and a line saying no action is needed if they did not request it
