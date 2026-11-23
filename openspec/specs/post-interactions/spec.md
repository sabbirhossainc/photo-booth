# post-interactions Specification

## Purpose

Defines how liking, commenting, editing and deleting posts and comments behave in the app and what the posts API
returns to support them, so every action works the first time, updates instantly and never disturbs the page.

## Requirements

### Requirement: Like and unlike with visible state
Each post SHALL show whether the signed-in user has liked it, and pressing the like control SHALL toggle that state
and the like count immediately, before the server answers.

#### Scenario: Like a post
- **GIVEN** a signed-in user viewing a post they have not liked
- **WHEN** they press the like control
- **THEN** the control shows the liked state and the count increases by one at once, and the state is still liked after a reload

#### Scenario: Unlike a post
- **GIVEN** a post the user has liked
- **WHEN** they press the like control
- **THEN** the control returns to the unliked state and the count decreases by one

#### Scenario: Like fails on the server
- **WHEN** the like request fails
- **THEN** the control and count return to their previous values and an error message is shown

#### Scenario: Rapid repeated presses
- **WHEN** the user presses the like control several times in quick succession
- **THEN** the final state matches the number of presses (odd means liked), and the server and screen agree once the requests settle

### Requirement: Actions never disturb the page
Liking, commenting, editing and deleting SHALL update only the affected post or comment. They MUST NOT reload the
feed, reset its scroll position, discard loaded pages or replace the page with a loading screen.

#### Scenario: Like deep in the feed
- **GIVEN** the user has scrolled past three loaded pages of the feed
- **WHEN** they like a post
- **THEN** the feed stays where it is, no other post changes, and no page-wide loading indicator appears

#### Scenario: Comment from the feed
- **WHEN** the user submits a comment on a post in the feed
- **THEN** the comment count increases, the input clears, and the feed's position and loaded posts are unchanged

### Requirement: Add a comment
A signed-in user SHALL be able to add a comment from the feed and from the post page by pressing a send control or the
Enter key. Empty or whitespace-only comments MUST NOT be sent. The new comment SHALL appear immediately.

#### Scenario: Add a comment
- **WHEN** the user types "Nice shot" and sends it
- **THEN** the comment appears in the post's comments right away with the user's name and avatar, and the input is cleared

#### Scenario: Empty comment
- **WHEN** the user tries to send a comment containing only spaces
- **THEN** nothing is sent and the send control is disabled

#### Scenario: Comment fails
- **WHEN** adding a comment fails on the server
- **THEN** the comment is removed from the list, the typed text is restored in the input, and an error message is shown

### Requirement: Edit and delete own comments
The author of a comment SHALL be able to edit its text and delete it from the post page. Other users MUST NOT be
offered these controls. Deleting SHALL ask for confirmation.

#### Scenario: Edit a comment
- **WHEN** the author edits a comment and saves
- **THEN** the new text replaces the old text in place and an "edited" marker is shown

#### Scenario: Delete a comment
- **WHEN** the author confirms deleting a comment
- **THEN** the comment disappears and the comment count decreases by one

#### Scenario: Someone else's comment
- **WHEN** a user views a comment written by another user
- **THEN** no edit or delete control is offered

### Requirement: Edit and delete own posts
The author of a post SHALL be able to edit its caption and delete the post from a menu on the post. Other users MUST
NOT be offered these controls. Deleting SHALL ask for confirmation and remove the post everywhere it is shown.

#### Scenario: Edit a caption
- **WHEN** the author changes a caption and saves
- **THEN** the new caption is shown on the feed, the post page and the profile without a reload

#### Scenario: Delete a post
- **WHEN** the author confirms deleting a post from the feed
- **THEN** the post leaves the feed and the profile grid, and the user stays in place on the feed

#### Scenario: Delete a post from its own page
- **WHEN** the author deletes a post while viewing its page
- **THEN** they are taken back to the feed

### Requirement: Share a post
The share control SHALL open the device's native share sheet when available and otherwise copy the post's full URL to
the clipboard. It SHALL share a full address, including the site origin.

#### Scenario: Native share available
- **WHEN** the user presses share on a device that supports sharing
- **THEN** the share sheet opens with the post's full URL

#### Scenario: Clipboard fallback
- **WHEN** the user presses share on a device without a share sheet
- **THEN** the full URL is copied and a short "Link copied" message appears

### Requirement: Actions that need an account
When a signed-out visitor presses like, comment, share-to-profile or create, the app SHALL ask them to log in and, after
they do, return them to the same place.

#### Scenario: Signed-out like
- **GIVEN** a visitor who is not logged in views the public feed
- **WHEN** they press the like control
- **THEN** a login prompt appears, and after logging in they return to the same post

### Requirement: Post list payload supports the feed
The posts list SHALL return for each post its author, caption, image, like count, comment count, whether the requesting
user has liked it (`likedByMe`, false for anonymous requests) and at most three recent likers for display. It MUST NOT
include the full comment list. The single-post endpoint SHALL return the full comments.

#### Scenario: Feed request
- **WHEN** the feed is requested
- **THEN** each post carries counts and `likedByMe`, and the response has no full comment bodies

#### Scenario: Post page request
- **WHEN** a single post is requested
- **THEN** the response includes all comments with their authors and `likedByMe`

### Requirement: Feed pagination is stable
Loading more of the feed SHALL append posts in order without duplicates, and SHALL not skip or repeat a post when new
posts have been published since the first page was loaded.

#### Scenario: New post while scrolling
- **GIVEN** the user has loaded the first page and another user then publishes a post
- **WHEN** the user loads the next page
- **THEN** no post from the first page appears again

### Requirement: Notifications show read state
The notifications page SHALL mark unread notifications visibly, mark them read when opened, and let the user mark all as
read. Each notification SHALL link to the post or profile it refers to.

#### Scenario: Open notifications
- **GIVEN** the user has two unread notifications
- **WHEN** they open the notifications page
- **THEN** both are shown as unread, and are marked read afterward so the unread badge clears

#### Scenario: Unread badge
- **WHEN** the user has unread notifications
- **THEN** the navigation shows an unread dot or count on the notifications item
