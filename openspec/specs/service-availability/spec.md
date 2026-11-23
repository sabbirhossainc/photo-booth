# service-availability Specification

## Purpose

Keeps the free-tier API responsive for portfolio visitors. It covers a health endpoint, a scheduled keep-alive ping,
and the client's behaviour when the API is still waking up.

## Requirements

### Requirement: Health endpoint
The API SHALL expose an unauthenticated `GET /api/health` endpoint. It returns 200 with `{"status":"ok"}` when the API
can reach its database, and 503 when it cannot. The response MUST NOT include secrets or internal details.

#### Scenario: Healthy service
- **WHEN** the health endpoint is called and the database is reachable
- **THEN** the API responds 200 with `{"status":"ok"}`

#### Scenario: Database unreachable
- **WHEN** the health endpoint is called and the database cannot be reached
- **THEN** the API responds 503 without exposing connection details

### Requirement: Health checks are not rate limited
Requests to the health endpoint SHALL be exempt from the API's rate limits, so that scheduled pings never use up
visitors' request allowance.

#### Scenario: Frequent pings
- **WHEN** the health endpoint is called every few minutes for a whole day
- **THEN** every call is answered, and visitors' rate-limit counters are unaffected

### Requirement: Scheduled keep-alive ping
A free external scheduler SHALL call the health endpoint at an interval shorter than the host's idle timeout. With a
15-minute idle timeout, the interval is every 10 minutes.

#### Scenario: Visitor after a quiet hour
- **GIVEN** no visitor has used the app for an hour
- **WHEN** a visitor opens the app
- **THEN** the API answers without a cold-start delay

### Requirement: Wake-up screen
When the app starts, the client SHALL check the health endpoint. If no healthy response arrives within 3 seconds, it
SHALL show a "Waking up the server…" screen and keep checking until the API is healthy.

#### Scenario: Cold start despite the ping
- **GIVEN** the API is asleep
- **WHEN** a visitor opens the app
- **THEN** a "Waking up the server…" message appears within about 3 seconds, and the app continues on its own once the API is healthy

#### Scenario: Warm server
- **WHEN** the health endpoint answers within 3 seconds
- **THEN** no wake-up screen is shown

### Requirement: Wake-up gives up gracefully
If the API stays unhealthy for 90 seconds, the client SHALL stop checking and show an error message with a retry
button.

#### Scenario: API down
- **WHEN** the health endpoint fails for 90 seconds
- **THEN** the visitor sees an error message with a Retry button, and pressing it restarts the check
