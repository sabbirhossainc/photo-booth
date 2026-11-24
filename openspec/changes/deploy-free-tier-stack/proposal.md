# Proposal

## Why

Photo Booth is becoming a personal portfolio project and needs to run publicly at zero cost, with no credit card on
file. Today it can't: the backend keeps all data (NeDB) and uploaded images (multer) on local disk, which no free host
preserves. The frontend build is also broken, and the auth flow leaves visitors stuck in a dead session within
minutes. This change makes the full stack deployable and usable on free tiers.

## What Changes

- **Hosting:** the frontend runs on Netlify Free, the Express API on a Render free web service, data in a MongoDB Atlas
  free cluster, and images in Cloudinary Free. Everything stays at $0 with no card.
- **BREAKING (data storage):** NeDB is replaced with MongoDB Atlas. The deployment starts with an empty database; the
  local `data/*.db` files are not migrated.
- **BREAKING (API contract):** post images and avatars are no longer sent to the API as multipart files. The browser
  uploads them straight to Cloudinary using a short-lived signature from the API, then sends the resulting URL. Stored
  image values become absolute URLs instead of `uploads/...` paths.
- **Data cleanup:** deleting a post also removes its comments, its notifications and its Cloudinary image.
- **Auth fixes:** the client refreshes tokens only for expired access tokens, shares one refresh across concurrent
  requests, logs the user out when a refresh fails, and calls the server on logout. The server honours its configured
  token lifetimes.
- **Availability:** a `/api/health` endpoint, a free scheduled ping that keeps the Render service awake, and a
  "Waking up the server…" screen as a fallback.
- **Security:** required secrets with no fallback values, security headers, rate limiting, CORS restricted to the
  frontend origin, and password reset by email turned off until there is a way to send email.
- **Demo data:** a seed script creates a demo account and sample posts so visitors can try the app at once.
- **BREAKING (repo layout):** the repo becomes a light npm-workspaces monorepo (`apps/web`, `apps/api`) with the
  backend tracked in git. The build is fixed (missing `logo-2.svg` references), and the frontend gets SPA routing on
  Netlify.

## Capabilities

### New Capabilities

- `auth-session`: issuing, refreshing and ending user sessions, both the API token rules and the client's handling of
  expiry, refresh failure and logout.
- `media-uploads`: how post images and avatars are uploaded, stored, validated and cleaned up.
- `data-persistence`: user data surviving restarts and redeploys, plus deletion cascading to related records.
- `service-availability`: the health endpoint, the keep-alive schedule and the client's behaviour while the API wakes
  up.
- `api-security`: required secrets, allowed origins, rate limits, security headers and turning off endpoints that
  can't work in production.
- `demo-account`: a seeded, resettable demo account with sample content for portfolio visitors.

### Modified Capabilities

None. There are no existing specs in `openspec/specs/`.

## Impact

- **Backend (`backend/` moving to `apps/api/`):**
  - `config/database.js` is rewritten for MongoDB.
  - Models change from callbacks to the Mongo driver.
  - `middleware/upload.js` is replaced by a signature endpoint.
  - `config/jwt.js` and `models/Token.js` change for token lifetimes.
  - `index.js` gains the health route, security middleware and `dotenv`.
  - A new seed script is added.
- **Frontend (repo root moving to `apps/web/`):**
  - `hooks/useAxios.js` is rewritten as one shared interceptor.
  - `components/auth/Logout.jsx` calls the server.
  - `helpers/constuctImgUrl.js` handles absolute URLs.
  - Create post and avatar upload switch to direct Cloudinary upload.
  - A wake-up screen is added.
  - The `logo-2.svg` references are fixed.
  - An SPA redirect is added for Netlify.
- **Dependencies:**
  - Add `mongodb`, `cloudinary` and `dotenv` (now actually loaded).
  - Turn on the already-installed `helmet` and `express-rate-limit`.
  - Remove `nedb`, `multer` and the stray `i` and `npm` packages.
  - Keep one npm lockfile.
- **External services (all free tier):** Netlify, Render, MongoDB Atlas, Cloudinary, and a free cron service
  (e.g. cron-job.org).
- **Out of scope:**
  - the shared-loading state redesign and the smaller UI bugs listed in `exploration.md`
  - unfinished features (profile grid, likes state, notifications polish)
  - custom domains and sending email
