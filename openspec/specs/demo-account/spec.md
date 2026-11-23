# demo-account Specification

## Purpose

Gives portfolio visitors a ready-made account with sample content, so they can try every feature at once without
signing up, and lets the owner restore it to a known state.

## Requirements

### Requirement: Seed creates demo content
A seed command SHALL create a demo user, at least one other sample user, and at least six sample posts with images,
likes and comments. Re-running it MUST NOT create duplicates.

#### Scenario: First seed on an empty database
- **WHEN** the seed command runs against an empty database
- **THEN** the demo user, sample users and sample posts exist, and the feed shows the sample posts

#### Scenario: Seed runs twice
- **WHEN** the seed command runs a second time
- **THEN** there is still exactly one demo user and no duplicated sample posts

### Requirement: Seed resets the demo account
Running the seed SHALL restore the demo user's password, name, bio and avatar to their seeded values. It SHALL delete
any posts the demo user created after seeding. Other real users' data MUST NOT be touched.

#### Scenario: Visitor vandalised the demo profile
- **GIVEN** a visitor changed the demo user's bio and added posts
- **WHEN** the owner runs the seed command
- **THEN** the demo bio is restored, the added posts are gone, and real users' posts remain

### Requirement: One-click demo login
The login page SHALL offer a "Try the demo" action that logs in as the demo user without typing credentials.

#### Scenario: Recruiter tries the app
- **WHEN** a visitor presses "Try the demo" on the login page
- **THEN** they are logged in as the demo user and taken to the feed

### Requirement: Demo credentials are protected
The demo user SHALL NOT be able to change their password. The API SHALL reject a password change for the demo user
with 403.

#### Scenario: Visitor tries to lock others out
- **WHEN** someone logged in as the demo user submits a password change
- **THEN** the API responds 403, and the demo login keeps working for everyone

### Requirement: Seed credentials come from configuration
The demo user's email and password SHALL come from configuration, not from source code.

#### Scenario: Custom demo password
- **GIVEN** the demo password is configured
- **WHEN** the seed runs
- **THEN** the demo user can log in with that configured password
