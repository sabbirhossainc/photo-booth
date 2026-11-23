# media-uploads Specification

## Purpose

Defines how post images and user avatars are uploaded, validated, stored and removed, so that media survives restarts
on hosts with no persistent disk.

## Requirements

### Requirement: Signed upload authorization
The API SHALL give authenticated users a short-lived upload authorization for the media store. It MUST reject
unauthenticated requests, and each authorization SHALL be scoped to images and to this app's media location.

#### Scenario: Authenticated user requests an upload signature
- **WHEN** a logged-in user requests an upload authorization
- **THEN** the API returns the signed parameters needed to upload one image directly to the media store

#### Scenario: Anonymous request
- **WHEN** a request without a valid access token asks for an upload authorization
- **THEN** the API responds 401

### Requirement: Direct browser upload
The web client SHALL upload images directly from the browser to the media store, and SHALL send only the resulting
image URL and identifier to the API. Image file bytes MUST NOT pass through the API.

#### Scenario: Create a post with an image
- **WHEN** a user picks an image and publishes a post
- **THEN** the image is uploaded to the media store, the post is created with that image's URL, and the feed shows it

#### Scenario: Change avatar
- **WHEN** a user picks a new avatar image
- **THEN** it is uploaded to the media store and the user's profile and sidebar show the new avatar

### Requirement: Upload constraints
The client SHALL reject files that are not images, or are larger than 5 MB, before uploading. The API SHALL accept
an image URL only if it points to this app's media location.

#### Scenario: Oversized file
- **WHEN** a user selects a 7 MB image
- **THEN** the client shows an error and nothing is uploaded

#### Scenario: Foreign image URL
- **WHEN** a client submits a post whose image URL points outside this app's media location
- **THEN** the API responds 400 and no post is created

### Requirement: Image is required for a post
The client SHALL NOT allow publishing a post without an image, and the API SHALL reject post creation without a valid
image URL.

#### Scenario: Publish without image
- **WHEN** a user presses Post without choosing an image
- **THEN** the client shows an error and no request is sent

### Requirement: Image URLs are absolute
Stored image values for posts and avatars SHALL be absolute HTTPS URLs that the client renders as they are. A missing
avatar SHALL fall back to the default avatar image.

#### Scenario: Rendering a post image
- **WHEN** the feed shows a post
- **THEN** the image element uses the stored URL unchanged

#### Scenario: User without avatar
- **WHEN** a user has never set an avatar
- **THEN** the default avatar image is shown

### Requirement: Replaced and deleted media are removed
When an avatar is replaced, or a post is deleted, the API SHALL delete the previous image from the media store. A
failure to delete MUST NOT fail the user's action.

#### Scenario: Avatar replaced
- **WHEN** a user uploads a new avatar
- **THEN** the old avatar image is deleted from the media store

#### Scenario: Media deletion fails
- **WHEN** a post is deleted and removing its image from the media store fails
- **THEN** the post is still deleted, the API responds success, and the failure is logged
