# seo-and-sharing Specification

## Purpose

Makes the app discoverable and well presented when found in search or shared as a link, and defines which pages are
public, indexable and described by metadata.

## Requirements

### Requirement: Per-page title and description
Every page SHALL set a unique, descriptive document title and meta description that update on navigation. Titles SHALL
follow the pattern "<page> | Photo Booth" except the home page.

#### Scenario: Navigate between pages
- **WHEN** the user moves from the feed to a profile
- **THEN** the browser tab title and meta description change to describe the profile

#### Scenario: Post page
- **WHEN** a post page is shown
- **THEN** its title includes the author's name and the start of the caption, and its description is the caption trimmed to about 155 characters

### Requirement: Open Graph and Twitter cards
Every page SHALL declare Open Graph (`og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `og:site_name`) and
Twitter card (`summary_large_image`) metadata. The image SHALL be absolute, at least 1200x630, and fall back to a
branded default when the page has none.

#### Scenario: Share the home page
- **WHEN** the home URL is pasted into a chat or social app
- **THEN** the preview shows the site name, description and the default share image

#### Scenario: Share a post
- **WHEN** a post URL is pasted into a chat or social app
- **THEN** the preview shows the post's image, the author's name and the caption

### Requirement: Link previews work without JavaScript
For post and profile URLs, a crawler that does not run JavaScript SHALL receive HTML with that page's own Open Graph
and Twitter tags. Normal browsers SHALL be unaffected. If the data cannot be fetched, the default tags SHALL be
served and the request MUST still succeed.

#### Scenario: Crawler requests a post
- **WHEN** a link-preview crawler requests a post URL
- **THEN** the returned HTML contains that post's title, description and image in its head

#### Scenario: Post deleted or API asleep
- **WHEN** the post cannot be fetched
- **THEN** the response is the normal page with default tags, not an error

### Requirement: Canonical URLs
Each indexable page SHALL declare one canonical absolute URL. A post SHALL have a single canonical address regardless of
how it was reached, and old post URLs SHALL redirect to it.

#### Scenario: Old post URL
- **WHEN** someone opens `/post-details/<id>`
- **THEN** they land on `/post/<id>` and the canonical URL is the new one

### Requirement: Indexing rules
Public pages (home, post, profile, login, register, forgot password) SHALL be indexable except where noted. Private or
utility pages (edit profile, notifications, create post, reset password, not found) SHALL carry `noindex`. Login-gated
content MUST NOT be indexable.

#### Scenario: Private page
- **WHEN** the notifications page is shown
- **THEN** the page declares `noindex`

#### Scenario: Not found
- **WHEN** an unknown URL is opened
- **THEN** the page declares `noindex` and shows the not-found message

### Requirement: Public post and profile pages
Post pages and profile pages SHALL be viewable without logging in. Actions on them SHALL still require an account, and
private data (email address, notifications) MUST NOT appear to signed-out visitors.

#### Scenario: Visitor opens a shared post
- **GIVEN** a visitor who is not logged in
- **WHEN** they open a post link
- **THEN** they see the image, caption, likes and comments, and pressing like or comment prompts them to log in

#### Scenario: Profile shows no email
- **WHEN** a signed-out visitor opens a profile
- **THEN** the page shows name, bio, avatar and posts but not the email address

### Requirement: Structured data
The home page SHALL include `WebSite` structured data, and post pages SHALL include `SocialMediaPosting` structured data
with author, date, image and caption. Structured data SHALL match the visible content.

#### Scenario: Post structured data
- **WHEN** a post page is rendered
- **THEN** its JSON-LD names the post's author, publish date and image

### Requirement: Robots and sitemap
The site SHALL serve `/robots.txt` that allows public pages, disallows private routes and points to `/sitemap.xml`. The
sitemap SHALL list the public static pages and the most recent posts, and be served as valid XML.

#### Scenario: Fetch robots
- **WHEN** a crawler requests `/robots.txt`
- **THEN** it receives rules disallowing private routes and the sitemap location

#### Scenario: Fetch sitemap
- **WHEN** a crawler requests `/sitemap.xml`
- **THEN** it receives valid XML listing public pages and recent post URLs, and still succeeds if the API is asleep (static pages only)

### Requirement: Installable web app metadata
The site SHALL ship a web app manifest (name, short name, icons including a maskable icon, theme and background
colours, display mode) and the head tags for the theme colour, favicon and touch icons.

#### Scenario: Add to home screen
- **WHEN** a user adds the site to their phone's home screen
- **THEN** it uses the app name and icon from the manifest and opens without browser chrome

### Requirement: Social images are optimised
A post's share image SHALL be delivered at the social card size (1200x630) from the media store's transformation, not as
the full-size original.

#### Scenario: Large original
- **WHEN** a post's original image is 4000 pixels wide
- **THEN** the `og:image` URL requests a 1200x630 version

### Requirement: Language and accessibility metadata
The document SHALL declare its language, and every informative image SHALL have alt text (the caption or "Photo by
<name>"). Decorative images SHALL have empty alt text.

#### Scenario: Post image alt text
- **WHEN** a post image is shown
- **THEN** its alt text describes it using the caption or the author's name
