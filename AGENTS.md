# AGENTS.md

This file provides guidance to coding agents (Claude Code, Codex, etc.) when working with code in this repository.

## Repository

npm-workspaces monorepo: `apps/web` (React 19 + Vite 6 + Tailwind 4 SPA), `apps/api` (Express 4 + MongoDB REST API, CommonJS), and `netlify/edge-functions` (link previews, sitemap). Specs and planned changes live in `openspec/` (OpenSpec spec-driven workflow). `exploration.md` is historical; the READMEs (root and `apps/api`) are current, including the full API env var table.

## Commands

Run from the repo root:

- `npm run dev` — API (:3000) and web (:5173) together; `dev:api` / `dev:web` separately
- `npm run build` — builds the web app to `apps/web/dist`
- `npm run lint`, `npm test` — run in both workspaces
- `npm run seed` — seeds demo data into the configured database

Single tests:
- API (Node's built-in runner): `npm test -w apps/api -- test/posts.test.js` or `node --test --test-name-pattern="..." apps/api/test/posts.test.js`
- Web (Vitest, jsdom, `src/**/*.test.{js,jsx}`): `npm test -w apps/web -- src/cache/patchPost.test.js`

Local web needs `apps/web/.env.local` with `VITE_SERVER_BASE_URL=http://localhost:3000/api`; the API needs `apps/api/.env` (copy `.env.example`). Missing required API env vars make it exit at startup (no fallback secrets).

## Architecture

**API** (`apps/api`): `app.js` builds the Express app (helmet, CORS from `CORS_ORIGINS`, 100 KB body limit, `/api/health` mounted before rate limiting, stricter limiters on auth routes); `index.js` starts it, so tests import `app.js`. `config/env.js` validates env first. Layers: `routes/` → `controllers/` → `models/` (native `mongodb` driver via `config/database.js`, no ORM) with `libs/serializers.js` shaping responses, `libs/cursor.js` for cursor pagination, and `libs/mailer.js` (SMTP; in dev without SMTP it logs the reset link). Errors return only `{message, code}` via `middleware/errorHandler.js`; `optionalAuth` lets feed/posts/profiles be read without login. Images go to Cloudinary via signed uploads (`routes/uploads.js`).

**Web** (`apps/web/src`): all server data goes through one TanStack Query cache (`lib/queryClient.js`, `lib/queryKeys.js`). Mutations in `queries/` update every view of a post/user at once via optimistic patchers in `cache/` (`patchPost`, `patchUser`, `postUpdaters`) and roll back with a message only if the server refuses — when adding post/user mutations, reuse these rather than refetching. Auth state is in `providers/AuthProvider.jsx` with axios interceptors in `api/authInterceptors.js`; guests can read public pages and actions open `AuthPromptProvider`, then return the user after login. Per-page title/canonical/social card is declared with `seo/Seo.jsx`. Colours are tokens in `src/index.css` (light/dark); motion respects reduced-motion.

**Edge/deploy**: Netlify builds only `apps/web` (`netlify.toml`, with an `ignore` rule that skips builds when web files are untouched) and serves the SPA with a catch-all redirect. Edge functions can't see build-time vars; they read `API_BASE_URL` from the Netlify site settings. API is hosted on Render; Render's free plan blocks SMTP ports 25/465/587 (use 2525).
