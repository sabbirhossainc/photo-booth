# Design

## Context

See `proposal.md` (Why) for motivation and `exploration.md` for the full findings this design builds on. Requirements
live in `specs/`.

The constraints that shape the approach:

- **Budget:** $0 with no credit card on any service.
- **The API host has no persistent disk.** Render's free web service loses local files on restart or sleep, sleeps
  after 15 minutes idle, and has 512 MB RAM, 0.1 CPU and 750 instance hours a month.
- **The backend is untracked.** It is CommonJS Express, currently gitignored, and stores everything through NeDB
  (`backend/config/database.js`) and multer disk storage (`backend/middleware/upload.js`).
- **The frontend sits at the repo root.** It is a Vite/React SPA, and its build is currently broken by
  `logo-2.svg` imports (`src/components/common/SideBar.jsx:2`, `src/pages/RegistrationPage.jsx:3`, `index.html:5`).
- **The auth interceptor is the bug source.** `src/hooks/useAxios.js` adds interceptors per component, refreshes on
  400 as well as 401, and never logs out after a failed refresh.

## Goals / Non-Goals

**Goals:**
- One `git push` to `main` redeploys both the web app and the API.
- Model files change as little as possible. The query style stays Mongo-like, as NeDB was.
- A visitor can open the link, press "Try the demo" and use every existing feature within seconds.

**Non-Goals:**
- Redesigning the shared `loading` state in `PostReducer` (exploration section 4A). This is a separate change; this
  one only touches upload and auth code paths.
- TypeScript, tests infrastructure, Docker, custom domains, email delivery and analytics.
- Moving old local data. Production starts empty plus seed data.

## Target architecture

```
 GitHub (main) --push--> Netlify build (apps/web) --> https://<site>.netlify.app
              \-------> Render build  (apps/api) --> https://<svc>.onrender.com/api
                                                          |            |
 cron-job.org --GET /api/health every 10 min-------------+            |
                                                          v            v
 Browser --(signed direct upload)--> Cloudinary     MongoDB Atlas free cluster
   ^  |                              photobooth/<env>/...   db: photobooth | photobooth_dev
   |  +-- API calls (Bearer) --------------------------> Render
   +-- image URLs (res.cloudinary.com) <-- Cloudinary CDN
```

## Decisions

### D1. Repo layout: npm workspaces, `apps/web` and `apps/api`

- **Layout:** the root `package.json` holds only `workspaces` and scripts. `dev` runs both apps through
  `concurrently`; the `dev:web`, `dev:api`, `build`, `lint` and `seed` scripts run in their workspace.
- **Moves:**
  - The frontend moves with `git mv` (`src/`, `public/`, `index.html`, `vite.config.js`, `eslint.config.js`,
    `.env` becoming `.env.local`) into `apps/web/`.
  - `backend/` moves to `apps/api/` and is committed. `data/`, `uploads/` and `.env` stay ignored.
- **Lockfile:** one root `package-lock.json`. Delete `backend/pnpm-lock.yaml` and `backend/package-lock.json`.
- **Lint:** each app has its own ESLint config. The web app keeps browser globals and ES modules; the API uses Node
  globals and CommonJS. This fixes the root-level lint scanning the backend.
- **Alternatives considered:**
  - Keeping the frontend at the root with `backend/` beside it: no workspace tooling, and the lint and lockfile
    problems remain.
  - Turborepo or Nx: overkill for two apps with nothing shared.

### D2. Database: MongoDB Atlas through the official `mongodb` driver, with string `_id`s

- **Driver:** use the native driver, not Mongoose. The existing static model classes already speak Mongo operators
  (`$set`, `$push`, `$pull`), so each model changes from a callback wrapper to `collection.find(...).sort().skip().limit().toArray()`.
- **Connection:** `config/database.js` becomes one cached `MongoClient` that connects at startup, and the
  `db.users`/`db.posts`/... shape is kept so controllers barely change.
- **String `_id`s:** every insert sets `_id: new ObjectId().toHexString()`. Controllers and the client compare ids
  with `===` and `!==` (for example `post.userId !== req.user._id` in `postController.js`). Real ObjectIds would
  silently break every ownership check. This meets the "Identifiers stay plain strings" requirement.
- **Indexes, created at startup:**
  - `users.email` (unique)
  - `posts.userId`, `posts.createdAt`
  - `comments.postId`
  - `notifications.userId`, `notifications.postId`
  - `tokens.token`
  - `tokens.expiresAt` (TTL, `expireAfterSeconds: 0`) for the expired-record cleanup requirement
- **Databases:** one Atlas free cluster, with `photobooth` for production and `photobooth_dev` for local development.
  Atlas allows one free cluster per project, and multiple databases on it are fine.
- **Cascade on post delete:** the controller deletes comments, then notifications (`postId`), then the post. Then it
  makes a best-effort Cloudinary delete. NeDB and the free cluster have no multi-document transactions worth relying
  on here; the order means an interruption leaves orphans that are invisible, not broken.
- **Alternatives considered:**
  - Mongoose: adds schemas, but means a bigger rewrite and ObjectId casting everywhere.
  - Postgres (Neon or Supabase free): every model and query would have to be rewritten.

### D3. Media: Cloudinary signed direct upload

- **Flow:**
  1. The client sends `POST /api/uploads/signature` with `{ kind: "post" | "avatar" }`; this requires auth.
  2. The API signs `{ timestamp, folder: photobooth/<env>/<kind>s, allowed_formats: jpg,jpeg,png,webp,gif }` with
     the Cloudinary API secret and returns `{ cloudName, apiKey, timestamp, folder, allowedFormats, signature }`.
  3. The browser sends the file to `https://api.cloudinary.com/v1_1/<cloud>/image/upload` and gets back `secure_url`
     and `public_id`.
  4. The client sends `POST /api/posts` (JSON: `caption`, `image`, `imagePublicId`) or `PATCH /api/users/me/avatar`
     (JSON: `avatar`, `avatarPublicId`).
- **API validation:** the API checks that `image` starts with `https://res.cloudinary.com/<cloud>/image/upload/` and
  that `imagePublicId` starts with the allowed folder. Otherwise it responds 400.
- **Removals:** delete `multer`, `middleware/upload.js` and the `/uploads` static route. `PATCH /api/posts/:id` drops
  file upload; editing a post's image is out of scope.
- **Size limit:** the client checks 5 MB and image type before uploading. Cloudinary's free plan has its own maximum
  image size as a second limit.
- **Client URLs:** `constuctImgUrl` returns absolute `http(s)` URLs as they are and keeps the fallback avatar for
  empty values.
- **Alternatives considered:**
  - Uploading through the API (multer memory storage, then Cloudinary): 0.1 CPU handling 5 MB bodies, plus
    double bandwidth.
  - Netlify Blobs: would tie the API to Netlify.
  - Unsigned upload presets: anyone could fill the account.

### D4. Auth: one shared interceptor, single-flight refresh

- **Server:**
  - `config/jwt.js` reads `JWT_EXPIRES_IN` (default `15m`) and `REFRESH_TOKEN_EXPIRES_IN` (default `7d`).
  - `Token.storeRefreshToken` derives `expiresAt` from the token's own `exp` claim, replacing the hard-coded
    20 minutes.
  - The auth middleware keeps its existing `TOKEN_EXPIRED` code.
- **Client:**
  - Replace the per-component `useAxios` interceptor setup. The interceptors are installed **once**, in an
    `ApiProvider` rendered inside `AuthProvider`, or a module-level `setupInterceptors(getAuth, setAuth, onLogout)`
    called once.
  - `useAxios()` keeps its signature and just returns `{ api }`, so the many call sites don't change.
  - The response interceptor reacts only to `status === 401 && data.code === "TOKEN_EXPIRED" && !config._retry`.
  - A module-level `refreshPromise` is shared: the first expiry starts the refresh and later ones await the same
    promise.
  - Retries go through `api`, not bare `axios`, so the request interceptor attaches the new token.
  - On refresh failure: `localStorage.removeItem("auth:cred")`, `setAuth({})`, reset the post state, and navigate
    to `/login`.
- **Logout:** `Logout.jsx` sends `POST /auth/logout` with `{ refreshToken }`, best effort, then clears local state.
  The server already deletes the user's refresh tokens.
- **Alternatives considered:**
  - httpOnly refresh cookies: better security, but cross-site cookies between `netlify.app` and `onrender.com` need
    `SameSite=None` and third-party cookie support, which browsers are removing. Revisit if both apps ever share one
    domain.

### D5. Availability: health endpoint, cron-job.org ping, client wake-up gate

- **Health endpoint:** `GET /api/health` runs `db.command({ ping: 1 })` and returns 200 `{status:"ok"}`, or 503
  `{status:"unavailable"}`. It is mounted **before** the rate limiter.
- **Keep-alive:** a cron-job.org job (free, no card) calls it every 10 minutes. A single always-on service uses about
  744 of Render's 750 monthly hours. The ping also keeps the Atlas cluster active, which reduces the risk of Atlas
  disabling an idle free cluster.
- **Client wake-up gate:** a `ServerGate` component wraps `<App/>` in `main.jsx`.
  - It calls `/api/health` once.
  - If there's no healthy answer within 3 seconds, it shows "Waking up the server…" and polls every 5 seconds.
  - After 90 seconds it shows an error with Retry.
  - The health check uses a plain `fetch`, not the auth-intercepted client.
- **Alternatives considered:**
  - GitHub Actions scheduled workflows: schedules can be delayed or skipped and are disabled after 60 days without
    repo activity.
  - UptimeRobot: also fine. cron-job.org was picked because it has 1-minute granularity and no monitor cap.

### D6. Security middleware

- **Order in `index.js`:**
  1. `require("dotenv").config()`
  2. Config validation (exit if a required variable is missing and `NODE_ENV=production`)
  3. `app.set("trust proxy", 1)` (Render sits behind one proxy, so rate limits see real IPs)
  4. `helmet()`
  5. `cors({ origin: allowlist })`
  6. `express.json({ limit: "100kb" })`
  7. `/api/health`
  8. Global rate limit: 300 requests per 15 minutes per IP
  9. Auth limiter on `/api/auth/login`, `/signup`, `/refresh-token` and `/demo`: 20 requests per 15 minutes
  10. Routes
  11. Error handler
- **CORS allowlist:** `CORS_ORIGINS` is a comma-separated list. In development it also includes
  `http://localhost:5173`.
- **Error handler:** maps `entity.too.large` to 413 and returns only `{ message, code? }`.
- **Password reset:** when `NODE_ENV=production`, `forgot-password` and `reset-password` return 501 and the
  `console.log` of the token is removed.

### D7. Demo account and seed

- **Seed script:** `apps/api/scripts/seed.js`, run as `npm run seed`. It connects to `MONGODB_URI`.
  - It upserts the demo user by `DEMO_EMAIL` and `DEMO_PASSWORD`, plus two sample users.
  - Sample users are flagged `isSeed: true`; the demo user is flagged `isDemo: true`.
  - It downloads free, Unsplash-licensed photos from Picsum (fixed photo ids, so the same pictures every time) and
    uploads them to Cloudinary under fixed public ids (`photobooth/<env>/seed/...`, `overwrite: true`, so it's
    idempotent). The branded third-party marketing graphics and personal photos that used to be bundled in
    `apps/web/src/assets/` have been removed; only the app's own logo files remain there, and the web app's
    placeholders use the same free Picsum photos or a neutral inline avatar.
  - It upserts sample posts, likes and comments with fixed ids.
- **Reset:** it deletes posts by the demo user that lack `isSeed`, along with their comments and notifications, and
  restores the demo profile fields. Real users' data is never touched.
- **Demo login:** `POST /api/auth/demo` (auth-rate-limited) logs in as the user with `isDemo: true` and returns the
  same payload as login. The demo password never ships in the frontend bundle. The login page's "Try the demo"
  button calls this.
- **Password guard:** `PATCH /users/me/password` returns 403 when `req.user.isDemo`.
- **Alternative considered:** baking the demo credentials into the frontend through `VITE_` variables. They would be
  public anyway, but the endpoint keeps the password changeable without rebuilding the frontend.

### D8. Hosting configuration

- **Netlify:**
  - `netlify.toml` at the repo root: `base = "."`, build command `npm run build -w apps/web` (Netlify installs dependencies from the root lockfile itself), publish
    `apps/web/dist`.
  - SPA fallback `[[redirects]] from="/*" to="/index.html" status=200`.
  - Environment variable `VITE_SERVER_BASE_URL=https://<svc>.onrender.com/api`. It's read at build time, so changing
    it requires a rebuild.
- **Render:**
  - Web service, free instance, root directory at the repo root, build command `npm ci -w apps/api`, start command
    `npm start -w apps/api`.
  - Environment: `NODE_ENV=production`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `MONGODB_URI`, `MONGODB_DB=photobooth`,
    `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CORS_ORIGINS`, `DEMO_EMAIL`,
    `DEMO_PASSWORD`.
  - The secrets are generated with `openssl rand -hex 32`.
  - Build filters: included paths `apps/api/**`, `package.json` and `package-lock.json`; ignored `**/*.md`. The
    service builds from the repo root, so without them every push (frontend or docs only) would redeploy and
    cold-restart the API.
- **Atlas network access:** `0.0.0.0/0`, because Render's free tier has no static outbound IPs. It's protected by a
  long random database password and a database user that can only read and write the `photobooth*` databases.
- **Templates:** `apps/api/.env.example` and `apps/web/.env.example` document every variable, without values.

## Risks / Trade-offs

- [Render may treat keep-alive pings as against its terms, or change its free tier] → Check Render's acceptable-use
  policy before turning on the cron job. The wake-up screen still covers cold starts if the ping is ever turned off.
  The API is plain Express, so it can move to another host.
- [Atlas open to `0.0.0.0/0`] → Use a strong generated password and a least-privilege database user. Never commit the
  URI. Rotate it if it leaks.
- [Free-tier limits: Netlify's 300 credits are a hard cap, Render reportedly has 5 GB of bandwidth, Cloudinary about
  25 credits] → Images are served from Cloudinary, not Render. A portfolio has little traffic. Check each dashboard's
  usage page monthly.
- [Demo account abuse: spam posts or profile edits] → Password changes are blocked. Re-running the seed resets demo
  content. Rate limits cap the volume.
- [A signed upload succeeds but post creation fails, leaving an orphaned Cloudinary image] → Accepted. Media is small
  and uses free credits; a later cleanup task could delete unreferenced assets in the folder.
- [Cascade delete isn't transactional] → The deletion order means partial failure leaves only invisible orphans.
  Re-deleting is safe.
- [The monorepo move rewrites every frontend path in git history views] → Use `git mv` in a dedicated commit so
  `git log --follow` keeps working.
- [Tokens in localStorage can be stolen by XSS] → Accepted for now (see D4). React escapes output and helmet adds
  headers. Revisit with same-domain cookies later.

## Migration Plan

1. **Repo restructure (no behaviour change):**
   - fix the `logo-2.svg` references
   - move the apps with `git mv` into `apps/web` and `apps/api`
   - set up workspaces and per-app ESLint
   - check that `npm run build` and `npm run dev` work locally
2. **Backend code:** Mongo, Cloudinary signatures, auth lifetimes, security, health endpoint, demo endpoint and seed.
   Run locally against `photobooth_dev` and the Cloudinary folder `photobooth/dev`.
3. **Frontend code:** direct uploads, one shared interceptor, logout call, wake-up gate, "Try the demo" button,
   absolute image URLs.
4. **Provision the free services:**
   - Atlas cluster and database user
   - Cloudinary account
   - Render service with its environment variables, then check `/api/health`
   - `npm run seed` against production
   - Netlify site with `VITE_SERVER_BASE_URL`
   - Add the Netlify URL to `CORS_ORIGINS` on Render
5. **Keep-alive:** after checking Render's terms, create the cron-job.org job (`GET /api/health`, every 10 minutes).
6. **Smoke test the live site:** demo login, scroll the feed, like, comment, create a post with an image, change the
   avatar, delete a post, then log out.
7. **Rollback:** both platforms keep earlier deploys. Use "redeploy previous" on Netlify or Render. Data and media are
   external, so code rollbacks don't lose data. The local NeDB setup remains in git history only.

## Open Questions

- The exact rate-limit numbers (300 and 20 per 15 minutes) may need tuning after real use; this doesn't change the
  approach.
- Whether to add a monthly reminder to re-run the seed, or re-seed by hand when needed.
