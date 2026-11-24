# Photo Booth

A full-stack photo-sharing app in the style of Threads: post photos, like and reply instantly, get notifications,
share links with proper previews, and recover your password by email. Light and dark themes, phone and desktop layouts.

- **Web:** React 19, React Router 7, Vite 6, Tailwind 4, TanStack Query, Radix, Motion (`apps/web`)
- **API:** Node.js, Express 4, MongoDB, JWT auth, SMTP email (`apps/api`)
- **Edge:** Netlify edge functions for link previews and `sitemap.xml` (`netlify/edge-functions`)

## Repository layout

```
photo-booth/
|-- package.json        npm workspaces + root scripts
|-- apps/
|   |-- web/            React SPA (Vite)
|   +-- api/            Express REST API
|-- netlify/            edge functions: link previews for posts and profiles, sitemap
|-- openspec/           specs and planned changes
+-- exploration.md      codebase findings
```

## Requirements

- Node.js 20 or newer (LTS)
- npm 10 or newer

## Local development

```bash
# from the repo root, once
npm install

# configure the web app (points it at the local API)
echo "VITE_SERVER_BASE_URL=http://localhost:3000/api" > apps/web/.env.local

# run the API (port 3000) and web app (port 5173) together
npm run dev
```

Open http://localhost:5173.

### Root scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and the web app together |
| `npm run dev:api` | Starts only the API (with auto-reload) |
| `npm run dev:web` | Starts only the web app |
| `npm run build` | Builds the web app into `apps/web/dist` |
| `npm run lint` | Lints both apps |
| `npm test` | Runs the API tests (`node --test`) and the web tests (Vitest) |
| `npm run seed` | Seeds demo data into the configured database |

Run any app-specific script with `npm run <script> -w apps/web` or `-w apps/api`.

## How the web app works

- **Server data** lives in one TanStack Query cache. Likes, replies, caption edits and deletes update every place a post
  is shown (feed, post page, profile) at once and are undone with a message only if the server refuses. Nothing shows a
  page-wide loading screen after the first load; first loads show skeletons.
- **Metadata:** every page declares its own title, description, canonical URL and social card (`src/seo`). Post and
  profile links also get correct previews for crawlers through the edge function.
- **Theme and motion:** colours come from tokens in `src/index.css` (light and dark). Animation uses Motion and the
  browser's view transitions, and is switched off for people who ask for reduced motion.
- **Public pages:** the feed, posts and profiles can be read without an account; actions ask you to log in and then
  bring you back.

### Configuration

| Where | Variable | Purpose |
|---|---|---|
| `apps/web` (build) | `VITE_SERVER_BASE_URL` | API address, including `/api` |
| `apps/web` (build) | `VITE_SITE_URL` | Public site address for canonical URLs and social cards (default `https://photobooth-hub.netlify.app`) |
| Netlify site | `API_BASE_URL` | API address for the edge functions (default: the production API) |
| Render (API) | `SMTP_*`, `MAIL_FROM`, `WEB_APP_URL` | Password reset email, see [`apps/api/README.md`](apps/api/README.md#password-reset-email) |

## API

See [`apps/api/README.md`](apps/api/README.md) for the endpoints and configuration.

## Deployment

Everything runs on free tiers with no card: the web app on **Netlify**, the API on **Render**, data on **MongoDB Atlas**
and images on **Cloudinary**. Pushing `main` redeploys Netlify (it skips the build when `apps/web` is untouched) and
Render (only when `apps/api` or the root package files change).

```
GitHub (main) --> Netlify (apps/web)  -->  https://<site>.netlify.app
              -> Render  (apps/api)  -->  https://<service>.onrender.com/api  --> MongoDB Atlas, Cloudinary
```

1. **Atlas:** allow `0.0.0.0/0` under Network Access (Render's free tier has no fixed IP) and use a long random password
   for the database user.
2. **Render (Web Service):** build `npm ci -w apps/api`, start `npm start -w apps/api`, health check `/api/health`, and build
   filters that include `apps/api/**`, `package.json` and `package-lock.json`. Set the variables listed in
   [`apps/api/README.md`](apps/api/README.md#configuration) with **new** random secrets for production (never reuse the local ones),
   plus `NODE_ENV=production`, `NODE_VERSION=22`, `MONGODB_DB=photobooth` and `CORS_ORIGINS=https://<your-site>.netlify.app`.
3. **Netlify:** import the repo and keep the settings from `netlify.toml`. `VITE_SERVER_BASE_URL` is baked in at build
   time, so changing it needs a new deploy.
4. **Seed the demo data** from your computer (Render's free tier has no shell), against the production database:
   `NODE_ENV=production MONGODB_DB=photobooth DEMO_EMAIL=<demo email> DEMO_PASSWORD=<demo password> npm run seed`.
5. **Optional keep-alive:** the free API sleeps after 15 idle minutes and the first visitor waits about a minute.
   A scheduled `GET /api/health` every 10 minutes avoids that. Render staff have asked free users not to keep
   services awake artificially, so read their current terms first.
6. **Password reset email:** follow [Setting up the email](apps/api/README.md#setting-up-the-email-brevo-free). On
   Render's free plan use `SMTP_PORT=2525`, because ports 25, 465 and 587 are blocked.

**Secrets** live only in `apps/api/.env` (git-ignored) and in the Render and Netlify dashboards. Only the `.env.example`
templates are committed. If a secret leaks, generate a new one, update it on the host and redeploy.

| Symptom | Likely cause |
|---|---|
| Deploy exits with `Missing required environment variable(s)` | Add the variable named in the log |
| Health check returns `503` | Atlas is unreachable: check Network Access and `MONGODB_URI` |
| Every request fails with a CORS error | `CORS_ORIGINS` doesn't exactly match the Netlify address (scheme, no trailing slash) |
| Image uploads fail with `403` | The Cloudinary key can't upload: use the root key under Settings → API Keys |
| "The demo account is not set up yet" | Run the seed against `photobooth` |
| Refreshing a page gives a Netlify 404 | `netlify.toml` wasn't picked up: the base directory must be empty |
| Reset says "email temporarily unavailable" | `SMTP_*` / `MAIL_FROM` missing on Render, port blocked (use `2525`) or sender not verified. The API's startup log prints `[mail] SMTP ready` or the error code |
