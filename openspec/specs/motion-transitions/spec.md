# motion-transitions Specification

## Purpose

Specifies the motion that makes the app feel fast and polished, like Threads, and the rules that keep it accessible and
cheap to run on phones.

## Requirements

### Requirement: Animated route changes
Navigating between pages SHALL animate with a short transition (under 300 ms). Opening a post from the feed SHALL
visually carry the post's image into the post page when the browser supports it, and SHALL fall back to a plain fade
otherwise. Back navigation SHALL animate in reverse.

#### Scenario: Open a post
- **WHEN** the user opens a post from the feed in a browser with view transitions
- **THEN** the post's image grows into its place on the post page instead of the page cutting abruptly

#### Scenario: Unsupported browser
- **WHEN** the browser lacks view transitions
- **THEN** navigation still works, with a simple fade or no animation

### Requirement: Like animation
Pressing like SHALL play a brief spring pop on the heart, fill it with the accent colour, and animate the count change
as a roll. Unlike SHALL reverse without the pop.

#### Scenario: Like
- **WHEN** the user likes a post
- **THEN** the heart scales up and settles in under 400 ms and the count rolls from n to n+1

### Requirement: Enter and exit animation for list items
Comments, notifications and newly published posts SHALL animate in (fade and slight rise). Deleted comments and posts
SHALL animate out and collapse their space smoothly rather than vanishing.

#### Scenario: New comment
- **WHEN** a comment is added
- **THEN** it fades in at its position and following content moves down smoothly

#### Scenario: Delete a comment
- **WHEN** a comment is deleted
- **THEN** it fades out and the items below close the gap smoothly

### Requirement: Overlay motion
Toasts SHALL slide and fade in and out. Sheets and menus SHALL rise from their anchor with a spring, and backdrops SHALL
fade. A bottom sheet on a touch screen SHALL be dismissible by dragging down.

#### Scenario: Open the composer on a phone
- **WHEN** the user opens the composer on a phone
- **THEN** it rises from the bottom, and dragging it down past a threshold closes it

### Requirement: Skeleton and loading motion
Skeletons SHALL shimmer subtly. Content that replaces a skeleton SHALL fade in without layout shift. Images SHALL fade in
when loaded and reserve their space beforehand.

#### Scenario: Feed arrives
- **WHEN** the first posts arrive
- **THEN** skeletons are replaced by posts that fade in, and nothing below jumps

### Requirement: Press and hover feedback
Buttons and rows SHALL give immediate feedback on press (a slight scale or tint) and on hover where hover exists. Feedback
SHALL begin within 100 ms of input.

#### Scenario: Press a button
- **WHEN** the user presses a button
- **THEN** it visibly responds on the same frame as the press

### Requirement: Reduced motion
When the user's system requests reduced motion, the app SHALL replace movement, scaling and springs with instant changes or
short fades, and MUST NOT run shimmer or auto-playing animation.

#### Scenario: Reduced motion on
- **GIVEN** the system setting "reduce motion" is on
- **WHEN** the user likes a post and navigates between pages
- **THEN** there is no pop, slide or image carry-over, only instant or fade changes

### Requirement: Motion stays cheap
Animations SHALL use only transform and opacity wherever possible, and MUST NOT delay any interaction: content and
controls SHALL be usable while an animation plays.

#### Scenario: Press during a transition
- **WHEN** the user presses a control while a page transition is playing
- **THEN** the press is handled immediately
