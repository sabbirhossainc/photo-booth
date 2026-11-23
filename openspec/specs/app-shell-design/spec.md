# app-shell-design Specification

## Purpose

Defines the app's visual system and responsive layout in the style of Threads: content-first, minimal chrome, usable on a
phone as well as a desktop, in light and dark themes.

## Requirements

### Requirement: Design tokens
Colours, type sizes, spacing, radii and shadows SHALL come from one shared set of tokens, and every page SHALL use them.
Hard-coded colours outside the token set MUST NOT remain in page styles.

#### Scenario: Change the accent colour
- **WHEN** the accent token is changed in one place
- **THEN** buttons, links, active navigation and focus rings all change together

### Requirement: Light and dark themes
The app SHALL offer light and dark themes. It SHALL follow the system setting by default, let the user override it from
the interface, remember the choice on the device, and apply the theme before first paint so there is no flash.

#### Scenario: System dark mode
- **GIVEN** the device is set to dark mode and the user has never chosen a theme
- **WHEN** the app opens
- **THEN** it appears in the dark theme with no light flash

#### Scenario: Manual override
- **WHEN** the user picks Light while the system is dark
- **THEN** the app switches to light immediately and stays light on the next visit

### Requirement: Centred single-column feed
The feed, post page, notifications and profile content SHALL sit in one centred column of about 600 to 700 pixels on wide
screens, with generous whitespace and no heavy borders, and fill the width on narrow screens.

#### Scenario: Wide screen
- **WHEN** the feed is shown on a 1440 pixel wide window
- **THEN** posts appear in a single centred column and the navigation is a slim rail on the left

### Requirement: Responsive navigation
On wide screens, navigation SHALL be a slim vertical rail of icons with the logo above and a menu (theme, log out) below.
On screens narrower than 768 pixels it SHALL be a bottom tab bar with Home, Create, Notifications and Profile. Navigation
MUST be present on every signed-in page at every width.

#### Scenario: Phone
- **WHEN** the app is opened on a 390 pixel wide screen
- **THEN** a bottom tab bar offers Home, Create, Notifications and Profile, and content is not hidden behind it

#### Scenario: Active item
- **WHEN** the user is on the notifications page
- **THEN** the Notifications item is visibly active and has an accessible current-page marker

### Requirement: Signed-out experience
A signed-out visitor SHALL see a top bar with the logo and Log in and Sign up actions on every public page, and the feed
without the signed-in navigation.

#### Scenario: Visitor on the feed
- **WHEN** a signed-out visitor opens the home page
- **THEN** they see the feed with a prompt to log in and no signed-in navigation

### Requirement: Thread-style post presentation
Each post SHALL be presented as a row with an avatar column and a content column: author name, relative time, caption,
media with rounded corners at its natural aspect ratio (capped in height), an icon action row (like, comment, share) and a
muted line of reply and like counts. Posts SHALL be separated by a hairline rule, not boxed cards.

#### Scenario: Tall photo
- **WHEN** a post's image is taller than 1.25 times its width
- **THEN** it is shown capped at that ratio without distorting it

#### Scenario: Counts
- **WHEN** a post has 3 comments and 12 likes
- **THEN** the counts read "3 replies · 12 likes" in a muted style

### Requirement: Thread-style replies
Comments SHALL be presented as replies in the same row style as posts, with the avatar column joined to the post by a
thin vertical line on the post page.

#### Scenario: Post page
- **WHEN** a post with replies is opened
- **THEN** the post is followed by its replies, each with avatar, name, time and text, connected by a vertical thread line

### Requirement: Composer
Creating a post SHALL start from a composer: an entry prompt at the top of the feed on wide screens and the Create
navigation item everywhere, opening a composer with an image picker and preview, a caption field with a remaining-character
count and a Post button. It SHALL open as a bottom sheet on phones and a centred dialog on wide screens, and as a normal
page when its URL is opened directly.

#### Scenario: Publish
- **WHEN** the user picks an image, types a caption and presses Post
- **THEN** the post is created, the composer closes, and the new post appears at the top of the feed

#### Scenario: No image
- **WHEN** the user presses Post without an image
- **THEN** an inline message asks for an image and nothing is sent

### Requirement: Restyled account pages
Login, sign up, forgot password and reset password SHALL share one centred auth layout with the logo, a short tagline, the
form, and links between the pages. Profile, edit profile, notifications and not-found pages SHALL use the same tokens and
column.

#### Scenario: Consistent auth pages
- **WHEN** the user moves between login, sign up and forgot password
- **THEN** the layout, spacing and button styles are the same and the logo does not shift

### Requirement: Accessibility baseline
Interactive controls SHALL be reachable and operable by keyboard with a visible focus ring, have accessible names, meet
WCAG AA contrast in both themes, have touch targets of at least 44 pixels on phones, and dialogs SHALL trap focus and
close on Escape. The page SHALL include a skip-to-content link.

#### Scenario: Keyboard use
- **WHEN** a user tabs through the feed
- **THEN** each like, comment, share and menu control receives a visible focus ring and can be activated with Enter or Space

#### Scenario: Dialog focus
- **WHEN** a dialog opens
- **THEN** focus moves into it, stays inside it, and returns to the opener when it closes

### Requirement: Safe-area and viewport handling
Layouts SHALL respect device safe areas (notches, home indicator), avoid horizontal scrolling at 320 pixels wide, and use
dynamic viewport height so mobile browser bars do not clip content.

#### Scenario: Small phone
- **WHEN** the app is opened at 320 pixels wide
- **THEN** no page needs horizontal scrolling and the tab bar clears the home indicator

### Requirement: Branding assets
The app SHALL use one logo set (mark and wordmark, light and dark variants) and one default avatar, and the legacy
unused images and styles SHALL be removed.

#### Scenario: Dark theme logo
- **WHEN** the dark theme is active
- **THEN** the logo remains clearly visible against the background
