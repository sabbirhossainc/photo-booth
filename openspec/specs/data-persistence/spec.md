# data-persistence Specification

## Purpose

Guarantees that users, posts, comments, likes, notifications and sessions survive API restarts, sleeps and redeploys,
and that deleting a post leaves no orphaned related records.

## Requirements

### Requirement: Data survives restarts and redeploys
All user-generated data and session records SHALL be stored outside the API server's own filesystem, so that they
persist when the API restarts, sleeps or is redeployed.

#### Scenario: Post survives a redeploy
- **GIVEN** a user has created a post
- **WHEN** the API is redeployed
- **THEN** the post, its likes and its comments are still returned by the API

#### Scenario: Session survives a sleep
- **GIVEN** a user logged in before the API went to sleep
- **WHEN** the API wakes up and the user's client refreshes its tokens
- **THEN** the refresh succeeds without logging in again

### Requirement: Identifiers stay plain strings
Every record identifier the API returns (`_id`, `userId`, `postId`, `fromUserId` and the entries in `likes`) SHALL be
a plain string, so that clients can compare them directly.

#### Scenario: Ownership check on the client
- **WHEN** the client compares a post's `user._id` with the logged-in user's `_id`
- **THEN** the comparison is true for the user's own posts and false for everyone else's

### Requirement: Unique email addresses
The system SHALL reject a signup whose email address is already registered.

#### Scenario: Duplicate signup
- **GIVEN** a user is registered with `a@example.com`
- **WHEN** someone signs up again with `a@example.com`
- **THEN** the API responds 400 with a message that the email is already in use

### Requirement: Post deletion cascades
Deleting a post SHALL also delete its comments and every notification that refers to it.

#### Scenario: Notifications for a deleted post
- **GIVEN** a post has a like notification and a comment notification
- **WHEN** the post's owner deletes the post
- **THEN** neither notification appears in the owner's notification list

#### Scenario: Comments for a deleted post
- **WHEN** a post with comments is deleted
- **THEN** none of its comments remain stored

### Requirement: Expired session records are cleaned up
The system SHALL automatically remove refresh-token and password-reset records once they have expired.

#### Scenario: Expired refresh token record
- **GIVEN** a refresh token expired more than a day ago
- **THEN** its stored record no longer exists
