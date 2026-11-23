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
| Render (API) | `SMTP_*`, `MAIL_FROM`, `WEB_APP_URL` | Password reset email, see `apps/api/README.md` and Step 8 of `instructions.md` |

## API

See [`apps/api/README.md`](apps/api/README.md) for the endpoints and configuration.
