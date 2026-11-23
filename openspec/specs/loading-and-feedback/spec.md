# loading-and-feedback Specification

## Purpose

Sets when the app may show loading indicators and messages, so users get immediate, proportionate feedback and never
lose their place because an action is in progress.

## Requirements

### Requirement: Skeletons for first load only
When a page loads its data for the first time, it SHALL show placeholder skeletons in the shape of the content. A
full-screen spinner MUST NOT replace a page that already has content on screen.

#### Scenario: First visit to the feed
- **WHEN** the feed is opening and its first page has not arrived
- **THEN** post-shaped skeletons are shown in the feed column, with the navigation already visible

#### Scenario: Returning to a loaded page
- **GIVEN** the user viewed the feed, opened a post and went back
- **WHEN** the feed appears again
- **THEN** the previously loaded posts show immediately with no skeleton, and fresh data is fetched quietly in the background

### Requirement: Page-level loading is scoped to the page
Loading state SHALL belong to the part of the page that is loading. Starting an action on one post MUST NOT put another
post, another page or the navigation into a loading state.

#### Scenario: Two actions at once
- **WHEN** the user likes one post and comments on another at the same time
- **THEN** each completes independently and neither shows a loading state on the other

### Requirement: Buttons show their own progress
A control that starts a request that can take noticeable time (log in, sign up, post, send reset email, save profile)
SHALL show a busy state on that control and prevent a second submit while it runs. Instant actions (like, comment)
MUST NOT show a spinner.

#### Scenario: Log in
- **WHEN** the user submits the login form
- **THEN** the Log in button shows a busy state and ignores further presses until the request ends

### Requirement: Toasts are proportionate
Success toasts SHALL appear only when the result is not otherwise visible (post published, link copied, password
changed, reset email sent). Likes, comments, unlikes and deletes that visibly change the page MUST NOT produce a
success toast. Failures SHALL always produce an error message that says what failed.

#### Scenario: Like a post
- **WHEN** a like succeeds
- **THEN** no toast appears

#### Scenario: Action fails
- **WHEN** deleting a comment fails
- **THEN** an error toast says the comment could not be deleted, and the comment is still shown

### Requirement: One toast at a time per cause
Toasts SHALL be queued by a single system, SHALL stack in order without replacing each other, and SHALL not repeat for
the same event. Each toast SHALL close itself after a few seconds and be dismissible. Errors SHALL stay long enough to
read.

#### Scenario: Two quick errors
- **WHEN** two different errors occur within a second
- **THEN** both are shown, stacked, and each disappears on its own timer

#### Scenario: Same event twice
- **WHEN** one failed request would otherwise raise the same message from several components
- **THEN** the user sees that message once

### Requirement: Errors are recoverable
When a page's data fails to load, the page SHALL show an inline message with a Retry control instead of a blank screen
or a redirect.

#### Scenario: Feed load fails
- **WHEN** the first feed request fails
- **THEN** the feed area shows "Couldn't load posts" with a Retry button, and pressing it requests the feed again

### Requirement: Session expiry is not an error toast storm
When the session ends, the app SHALL send the user to the login page once and SHALL NOT show an error toast for each
request that was in flight.

#### Scenario: Several requests fail at expiry
- **WHEN** three requests fail because the session ended
- **THEN** the user sees the login page and at most one message
