# Tasks

## 1. Fix the build and restructure the repo (no behaviour change)

- [x] 1.1 Replace the three `logo-2.svg` references (`src/components/common/SideBar.jsx`, `src/pages/RegistrationPage.jsx`, `index.html`) with `logo-filled.svg` / `logo.svg`; verify `npm run build` succeeds and the sidebar and register page show the logo in `npm run dev`
- [x] 1.2 Commit the current working state (logo files plus 1.1) as its own commit; verify `git status` is clean
- [x] 1.3 `git mv` the frontend (`src/`, `public/`, `index.html`, `vite.config.js`, `eslint.config.js`, `package.json`) into `apps/web/`, and rename `.env` to `apps/web/.env.local`; verify `git log --follow apps/web/src/App.jsx` shows the earlier history
- [x] 1.4 Remove `/backend/` from `.gitignore`, move `backend/` to `apps/api/`, keep `apps/api/data/`, `apps/api/uploads/` and `.env` ignored, then commit; verify `git ls-files apps/api` lists the source files but no `.db` files or uploads
- [x] 1.5 Create the root `package.json` with `workspaces: ["apps/*"]` and the scripts `dev` (both apps through `concurrently`), `dev:web`, `dev:api`, `build`, `lint` and `seed`. Delete `apps/api/pnpm-lock.yaml` and `apps/api/package-lock.json`, and remove the stray `i` and `npm` dependencies; verify a fresh `npm install` at the root creates one lockfile and `npm run dev` starts both apps
- [x] 1.6 Give `apps/api` its own ESLint config (Node globals, CommonJS) and scope the web config to `apps/web`; verify `npm run lint` reports no `require`/`module`/`process is not defined` errors
- [x] 1.7 Replace the root README (currently the Vite template) with a project overview, the workspace layout and local dev commands; verify that following it from a fresh clone starts both apps

## 2. API config, security and health

- [x] 2.1 Add a config module that loads `dotenv`, reads every variable listed in design D8, and exits naming any required variable that's missing when `NODE_ENV=production`; remove the fallback secrets from `config/jwt.js`. Verify that `NODE_ENV=production node index.js` without `JWT_SECRET` exits with a clear message
- [x] 2.2 Add `apps/api/.env.example` documenting every variable, without values; verify that every `process.env.X` read in `apps/api` appears in it (`grep -r "process.env" apps/api --include=*.js`)
- [x] 2.3 Wire up `trust proxy`, `helmet`, the CORS allowlist from `CORS_ORIGINS` (plus `localhost:5173` outside production) and `express.json({ limit: "100kb" })` in the order given in design D6; verify with `curl -i -H "Origin: https://evil.example" .../api/posts` (no `Access-Control-Allow-Origin`) and that the security headers appear on every response
- [x] 2.4 Add the global rate limiter (300 per 15 minutes) and the auth limiter (20 per 15 minutes on login, signup, refresh-token and demo), mounted after `/api/health`; verify that the 21st rapid login attempt gets 429, and that 50 rapid `/api/health` calls all get 200
- [x] 2.5 Add `GET /api/health` (database ping: 200 `{status:"ok"}`, or 503 `{status:"unavailable"}` with no details); verify both cases by pointing `MONGODB_URI` at an unreachable host for the 503
- [x] 2.6 Make forgot-password and reset-password return 501 in production, remove the console logging of reset tokens, and update the error handler (413 for oversized bodies, `{message, code?}` only); verify that a 200 KB JSON body gets 413 and that forgot-password gets 501 with `NODE_ENV=production`
- [x] 2.7 Update `apps/api/README.md` with the environment variables, security behaviour and health endpoint; verify that it matches `.env.example`

## 3. API storage on MongoDB Atlas

- [x] 3.1 Create a free Atlas cluster, a least-privilege database user, and the `photobooth_dev` database, with network access `0.0.0.0/0`; put `MONGODB_URI` and `MONGODB_DB` in `apps/api/.env`. Verify by connecting with `mongosh` or Atlas Data Explorer
- [x] 3.2 Rewrite `config/database.js` as one cached `MongoClient` that connects at startup, exposes the same `db.users`/`db.posts`/`db.comments`/`db.notifications`/`db.pokes`/`db.tokens` shape, and creates the indexes from design D2 (including the TTL index on `tokens.expiresAt`); verify the indexes appear in Atlas after a start
- [x] 3.3 Port the `User`, `Post`, `Comment`, `Notification`, `Poke` and `Token` models to the driver, with string `_id`s (`new ObjectId().toHexString()`), and fix `Poke.getUserPokes`; verify that signup, login, create post, like/unlike, comment add/edit/delete, poke and notifications all work through the existing frontend against `photobooth_dev`
- [x] 3.4 Map the duplicate-email error (index violation) to 400 "Email already in use"; verify that signing up twice with the same email gets 400
- [x] 3.5 Implement the post-delete cascade (comments, then notifications by `postId`, then the post); verify that after deleting a liked and commented post, its notifications are gone from the owner's notification page and the comments collection has none for that `postId`
- [x] 3.6 Make `getPostById` (and other user lookups) tolerate a deleted author instead of crashing; verify that a post whose author record was removed returns 200 with the fallback user
- [x] 3.7 Remove the `nedb` dependency and the `data/` creation code, and update or remove `scripts/clean*.js` and `CLEANUP_GUIDE.md` for Mongo; verify `grep -r nedb apps/api` finds nothing outside the lockfile history

## 4. Media uploads on Cloudinary

- [x] 4.1 Create a free Cloudinary account and add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` to `apps/api/.env`; verify the credentials with a one-off `cloudinary.api.ping()` call
- [x] 4.2 Add `POST /api/uploads/signature` (requires auth; `kind` is `post` or `avatar`; signs the timestamp, folder and allowed formats); verify it returns 401 without a token and a usable signature with one, by uploading a file with `curl` to Cloudinary using the returned values
- [x] 4.3 Change `POST /api/posts` to accept JSON `{caption, image, imagePublicId}`, requiring an image URL in the app's Cloudinary folder (400 otherwise); verify that a foreign URL gets 400, a missing image gets 400 and a valid one gets 201
- [x] 4.4 Change `PATCH /api/users/me/avatar` to accept JSON `{avatar, avatarPublicId}` and delete the previous avatar from Cloudinary on a best-effort basis; verify the old asset disappears from the Cloudinary media library
- [x] 4.5 Add a best-effort Cloudinary delete to the post-delete cascade (a failure is logged and doesn't fail the request); verify that deleting a post removes its image from the media library, and that with an invalid API secret the post still deletes
- [x] 4.6 Remove `multer`, `middleware/upload.js`, the `/uploads` static route and the upload-directory creation; verify the API starts and `grep -r multer apps/api` finds nothing
- [x] 4.7 Frontend: add a small upload helper (fetch a signature, check type and 5 MB, post to Cloudinary, return `{url, publicId}`) and use it in create post; block Post when there's no image (fix the `Object.entries(null)` crash in `PostCreateHeader.jsx`), and clear `newPost.image` when the preview X is pressed. Verify that creating a post with an image shows it in the feed, a 7 MB file shows an error, and Post with no image shows an error without a request
- [x] 4.8 Frontend: switch `ProfileEditHeader.jsx` to the upload helper and attach the file-input listener once, not on every click; verify that changing the avatar three times in a row makes exactly three uploads and updates the sidebar avatar
- [x] 4.9 Frontend: make `constuctImgUrl` return absolute `http(s)` URLs unchanged and keep the fallback for empty values; verify that post images, avatars, likes and notification avatars all render
- [x] 4.10 Document the upload flow and the new request shapes in `apps/api/README.md`; verify they match the implemented endpoints

## 5. Auth session fixes

- [x] 5.1 API: read `JWT_EXPIRES_IN` (default `15m`) and `REFRESH_TOKEN_EXPIRES_IN` (default `7d`), and set `Token.storeRefreshToken`'s `expiresAt` from the token's `exp` claim; verify that after login the stored token record's `expiresAt` is about 7 days out
- [x] 5.2 Frontend: replace the per-component interceptor setup in `useAxios.js` with one interceptor installation (design D4), keeping `useAxios()` returning `{ api }`; verify that logging the interceptor count shows one request and one response interceptor while the feed with 10 posts is open
- [x] 5.3 Frontend: refresh only on 401 with `TOKEN_EXPIRED`, using a shared refresh promise, and retry through `api`; verify by setting `JWT_EXPIRES_IN=10s` locally, waiting, then opening a page that fires several requests: the network tab shows exactly one `/auth/refresh-token` call and all requests succeed
- [x] 5.4 Frontend: on refresh failure, remove only `auth:cred`, reset auth and post state, and navigate to `/login`; verify with `REFRESH_TOKEN_EXPIRES_IN=30s`: after it expires, the next action lands on the login page and other localStorage keys survive
- [x] 5.5 Frontend: make `Logout.jsx` call `POST /auth/logout` with the refresh token on a best-effort basis, then clear the local session; verify that the old refresh token is rejected (401) by `/auth/refresh-token` after logout, and that logout still works with the API stopped
- [x] 5.6 Frontend: stop sending empty comments (trim and ignore) and clear the comment input after sending, in both `AddComment.jsx` and `PostDetailsAddComment.jsx`; verify that pressing Enter on an empty input sends no request and the input empties after a successful comment

## 6. Availability and the demo account

- [x] 6.1 Frontend: add `ServerGate` around `<App/>` (health check, wake-up message after 3 seconds, polling every 5 seconds, error with Retry after 90 seconds); verify with the API stopped (message, then the error after 90 seconds), then start the API and press Retry: the app loads
- [x] 6.2 API: add `isDemo`/`isSeed` flags, `POST /api/auth/demo` (logs in the `isDemo` user, behind the auth rate limit) and a 403 for password changes by the demo user; verify that `curl -X POST .../api/auth/demo` returns tokens and a password change with those tokens gets 403
- [x] 6.3 API: write `scripts/seed.js` plus an `npm run seed` script: upsert the demo user and two sample users from configuration, upload free Unsplash-licensed photos from Picsum (fixed photo ids) to `photobooth/<env>/seed/` with fixed public ids, upsert sample posts, likes and comments, and reset the demo content (design D7). Verify that running it twice leaves exactly one demo user and the same post count, and that a real user's post survives the reset
- [x] 6.4 Frontend: add a "Try the demo" button on the login page that calls `/auth/demo`, stores the session the same way as login, and navigates to the feed (`/`, not `/edit-profile`); verify that one click lands on a populated feed
- [x] 6.5 Document the seed command, the demo variables and the demo-account limits in `apps/api/README.md`; verify the documented command works as written

## 7. Provision and deploy

- [x] 7.1 Add `netlify.toml` (build `npm run build -w apps/web` (Netlify installs dependencies itself), publish `apps/web/dist`, SPA redirect `/* /index.html 200`) and `apps/web/.env.example`; verify a local `npm run build -w apps/web` produces `apps/web/dist/index.html`
- [ ] 7.2 Push to GitHub and create the Render free web service (repo root, build `npm ci -w apps/api`, start `npm start -w apps/api`, every production variable from design D8 with freshly generated secrets and `MONGODB_DB=photobooth`); verify `https://<svc>.onrender.com/api/health` returns `{"status":"ok"}`
- [ ] 7.3 Run `npm run seed` against the production database and Cloudinary folder; verify `GET /api/posts` on Render returns the sample posts with `res.cloudinary.com` image URLs
- [ ] 7.4 Create the Netlify site from the repo with `VITE_SERVER_BASE_URL=https://<svc>.onrender.com/api`, then add the Netlify URL to `CORS_ORIGINS` on Render and redeploy; verify that the live site loads, that refreshing `/post-details/<id>` doesn't 404, and that there are no CORS errors in the console
- [ ] 7.5 Read Render's current terms on keep-alive traffic, then create a cron-job.org job calling `GET /api/health` every 10 minutes; verify the cron job's history shows 200 responses and that the Render service shows no spin-down for 24 hours

## 8. End-to-end check on the live site

- [ ] 8.1 Run the smoke test on the deployed URLs in a fresh browser profile: "Try the demo", scroll the feed past page 1, like, comment, create a post with an image, change the avatar, delete the new post, view notifications, then log out. Every step works, and the API shows no 5xx in Render's logs
- [ ] 8.2 Sign up as a new user on the live site, log in, create a post, and confirm the demo account can see it; then run the seed and confirm the new user's post survives
- [ ] 8.3 Leave the site idle for at least 30 minutes, then reopen it; verify it answers without the wake-up screen (the keep-alive is working), and record each platform's free-tier usage (Netlify credits, Render hours and bandwidth, Cloudinary credits, Atlas storage) in the root README as a baseline

## Workflow follow-up

- Archive the change with `openspec archive deploy-free-tier-stack` after the live site passes group 8.
- Start a follow-up change for the shared-loading state redesign and the remaining UI bugs in `exploration.md`.
