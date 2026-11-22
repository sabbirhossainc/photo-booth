# Photo Booth API

Express REST API for Photo Booth: JWT auth, users, posts, likes, comments and notifications.

## Running locally

From the repo root:

```bash
npm install
cp apps/api/.env.example apps/api/.env   # then fill in the values (see below)
npm run dev:api                          # http://localhost:3000
```

## Configuration

All settings come from environment variables. Locally they're read from `apps/api/.env`; in production they're set
on the host. [`.env.example`](.env.example) lists every variable.

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | — | `production` on the deployed host. Turns on the production-only checks below |
| `PORT` | — | Port to listen on (default `3000`; Render sets it automatically) |
| `JWT_SECRET` | always | Secret for signing access tokens. Generate with `openssl rand -hex 32` |
| `REFRESH_TOKEN_SECRET` | always | Secret for signing refresh tokens. Use a different random value |
| `JWT_EXPIRES_IN` | — | Access token lifetime, e.g. `15m` |
| `REFRESH_TOKEN_EXPIRES_IN` | — | Refresh token lifetime, e.g. `7d` |
| `MONGODB_URI` | always | MongoDB Atlas connection string |
| `MONGODB_DB` | — | Database name (default `photobooth` in production, `photobooth_dev` locally) |
| `CLOUDINARY_CLOUD_NAME` | production | Cloudinary account for image storage |
| `CLOUDINARY_API_KEY` | production | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | production | Cloudinary API secret (used to sign uploads; never sent to the browser) |
| `CORS_ORIGINS` | production | Comma-separated browser origins allowed to call the API, e.g. `https://your-site.netlify.app` |
| `DEMO_EMAIL` | — | Demo account email, used by the seed script and demo login |
| `DEMO_PASSWORD` | — | Demo account password |

If a required variable is missing, the API prints the missing names and exits instead of starting. There are no
built-in fallback secrets.

## Security behaviour

- **Security headers** on every response (via `helmet`): `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Strict-Transport-Security`, and others.
- **CORS:** browsers may call the API only from `CORS_ORIGINS`. Outside production, `http://localhost:5173` is always
  allowed. Requests with no `Origin` header (curl, uptime pings) aren't affected.
- **Rate limits per client IP**, over a 15-minute window:
  - 300 requests to the whole API
  - 20 requests to `/api/auth/login`, `/signup`, `/refresh-token` and `/demo`
  - Over-limit requests get `429` with code `RATE_LIMITED`. `/api/health` is never rate limited.
- **Body size:** JSON and form bodies are limited to 100 KB. Larger ones get `413`.
- **Errors** return only `{ "message": "...", "code": "..." }`. Stack traces and database details stay in the
  server log.
- **Password reset:** `/api/auth/forgot-password` and `/api/auth/reset-password` return `501` in production, because
  there's no email channel to deliver reset tokens yet. Reset tokens are never logged.

## Demo account and seed data

```bash
npm run seed        # from the repo root
```

The seed needs `MONGODB_URI`, the three `CLOUDINARY_*` variables, `DEMO_EMAIL` and `DEMO_PASSWORD`. It writes to the
database in `MONGODB_DB` and the Cloudinary folder `photobooth/<prod|dev>/seed`.

What it creates:

- **The demo account** (`DEMO_EMAIL` / `DEMO_PASSWORD`). Visitors reach it with the **Try the demo** button on the
  login page, which calls `POST /api/auth/demo`.
- **Three sample users.** They have random passwords nobody knows, so nobody can log in as them.
- **Seven sample posts** with likes and comments, plus a few notifications for the demo account.
- **Photos:** free, Unsplash-licensed images from Picsum, downloaded and stored in Cloudinary under fixed names.

It's safe to run again; everything uses fixed ids, so nothing is duplicated. Each run also **resets the demo
account**:

- the demo profile and password go back to the seeded values
- posts created while logged in as the demo user are deleted, with their comments, notifications and images
- seed posts get their original captions and likes back

Real users' accounts and posts are never touched. The seed refuses to run if `DEMO_EMAIL` belongs to a real account.

Demo account limits:

- `POST /api/auth/demo` returns `503` with code `DEMO_UNAVAILABLE` until the seed has run.
- The demo account can't change its password (`403`, code `DEMO_READ_ONLY`), so it keeps working for everyone.
- Everything else works, including posting, liking and commenting. Re-run the seed to clean up after visitors.

## Health check

```
GET /api/health
```

- `200 {"status":"ok"}`: the API is up and can reach its database.
- `503 {"status":"unavailable"}`: the API is up but the database is unreachable.

It needs no authentication and isn't rate limited. The scheduled keep-alive ping calls this endpoint.

## Endpoints

All paths are prefixed with `/api`. "Auth" means the request needs an `Authorization: Bearer <accessToken>` header.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/signup` | — | Create an account; returns tokens and the user |
| POST | `/auth/login` | — | Log in; returns `accessToken`, `refreshToken`, `user` |
| POST | `/auth/refresh-token` | — | Exchange a refresh token for new tokens (the old one stops working) |
| POST | `/auth/logout` | yes | Revoke the user's refresh tokens |
| POST | `/auth/demo` | — | Log in as the shared demo account (after `npm run seed`) |
| GET | `/users/me` | yes | Current user |
| GET | `/users/:id` | — | A user's public profile |
| PATCH | `/users/me` | yes | Update `name`, `bio`, `website`, `gender` |
| PATCH | `/users/me/avatar` | yes | Change avatar: JSON `{ avatar, avatarPublicId }` (see Image uploads) |
| PATCH | `/users/me/password` | yes | Change password (`currentPassword`, `newPassword`) |
| POST | `/users/:id/poke` | yes | Poke another user |
| GET | `/posts?page=&limit=` | — | Feed, newest first |
| GET | `/posts/:id` | — | One post with likes and comments |
| GET | `/posts/user/:userId` | — | A user's posts |
| POST | `/posts` | yes | Create a post: JSON `{ caption, image, imagePublicId }` (see Image uploads) |
| PATCH | `/posts/:id` | yes | Edit your post's caption |
| DELETE | `/posts/:id` | yes | Delete your post |
| POST | `/posts/:id/like` | yes | Like or unlike |
| POST | `/posts/:id/comment` | yes | Add a comment (`text`) |
| PATCH | `/posts/comment/:commentId` | yes | Edit your comment |
| DELETE | `/posts/comment/:commentId` | yes | Delete your comment |
| GET | `/notifications` | yes | Your notifications, newest first |
| PATCH | `/notifications/:id/read` | yes | Mark as read |
| PATCH | `/notifications/:id/unread` | yes | Mark as unread |
| POST | `/uploads/signature` | yes | Get a signature to upload one image to Cloudinary: `{ kind: "post" \| "avatar" }` |

### Image uploads

Images go **straight from the browser to Cloudinary**. The API only signs the upload and stores the resulting URL,
so image bytes never pass through it.

```
Browser                          API                         Cloudinary
   | POST /api/uploads/signature  |                              |
   |  { kind: "post" }  --------> |  signs timestamp + folder    |
   | <-------- { cloudName, apiKey, timestamp, folder,           |
   |             allowedFormats, signature, uploadUrl }          |
   |                                                             |
   | POST uploadUrl (multipart: file, api_key, timestamp,        |
   |   signature, folder, allowed_formats) --------------------> |
   | <------------------------------ { secure_url, public_id }   |
   |                                                             |
   | POST /api/posts { caption, image: secure_url,               |
   |                   imagePublicId: public_id } ->             |
```

Rules:

- **Signature request:** `kind` must be `post` or `avatar`. Without a token it gets `401`. If Cloudinary isn't
  configured it gets `503` with code `MEDIA_UNAVAILABLE`.
- **Signatures are scoped** to the folder `photobooth/<prod|dev>/<kind>s` and the formats jpg, jpeg, png, webp
  and gif.
- **The API accepts an image only from this app's account and folder:**
  - `image` must start with `https://res.cloudinary.com/<cloud>/image/upload/`
  - the public id must be in the folder for that kind
  - anything else gets `400`
  - a post can't be created without an image
- **Size and type** are checked by the web app before uploading: images only, 5 MB at most.
- **Cleanup:** replacing an avatar, or deleting a post, deletes the old image from Cloudinary. This is best effort:
  a failure is logged and never fails the request.
- **Editing:** `PATCH /posts/:id` only edits the caption. A post's image can't be changed.

### Sessions and token refresh

- **Lifetimes:** login and signup return an access token (default 15 minutes, `JWT_EXPIRES_IN`) and a refresh token
  (default 7 days, `REFRESH_TOKEN_EXPIRES_IN`). The stored refresh-token record expires at the same moment as the
  token, and Mongo deletes expired records automatically.
- **Refreshing:** when a request fails with `401` and code `TOKEN_EXPIRED`, call `POST /auth/refresh-token` with
  `{ refreshToken }`. The response contains a **new** access and refresh token; the old refresh token stops working.
  Refresh only for `TOKEN_EXPIRED`. Other errors, such as a `400` validation error, are not about the session.
- **Concurrent requests:** if several requests expire together, send one refresh and retry them all with its result.
  Two refreshes with the same token race, and the second fails.
- **Logout:** `POST /auth/logout` deletes every refresh token for the user, so a refresh token from before logout
  gets `401`.

The web app implements this in `apps/web/src/api/authInterceptors.js`.

### Auth error codes

`401` responses carry a `code` so clients can react correctly:

| Code | Meaning |
|---|---|
| `NO_TOKEN` | No bearer token was sent |
| `TOKEN_EXPIRED` | The access token expired: refresh and retry |
| `INVALID_TOKEN` | The token is malformed or signed with another secret |
| `USER_NOT_FOUND` | The token's user no longer exists |
