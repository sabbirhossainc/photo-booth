# Design

## Context

Observed in the code (see `exploration.md` for the longer analysis):

- **One global post store.** `PostProvider` holds `posts`, `post`, `loading`, `success`, `error` in a single reducer. Every
  like, comment and delete dispatches `DATA_FETCHING`, which flips `loading`; `HomePage` and `PostDetailsPage` return a
  full-screen `<Loading>` when it is set, unmounting the feed. After the action, `fetchAllPost` reloads page 1 only. That is
  the "loading on every action" bug, and it also loses scroll and loaded pages.
- **Toasts keyed off shared state.** About four `useDialog` hooks per post watch `state.success`/`state.error` and open one
  shared portal. Messages repeat, collide, and `useDialog` fires once per component lifetime.
- **No liked state.** `likes` is an array of full user objects for every post (N+1 lookups in `populatePostData`), the feed
  also embeds every comment of every post, and the client never checks whether the current user is in `likes`.
- **Auth already solid.** `src/api` has single-flight refresh keyed on `TOKEN_EXPIRED`; reuse it unchanged.
- **Forgot password.** The API has `forgot-password` and `reset-password`, but they return 501 in production, the token is
  stored in plain form, there is no mailer, no UI, and the existing `api-security` spec forbids offering the link.
- **Routing/SEO.** SPA on Netlify with a catch-all rewrite; one static `<title>`; post details and profiles sit behind
  `PrivateRoutes`, although `GET /posts/:id` and `GET /users/:id` are public. Login success navigates to the edit-profile page.
  `@view-transition { navigation: auto }` in CSS applies to multi-page navigations and does nothing in an SPA.
- **Layout.** Fixed 250px sidebar, `hidden md:flex`, so phones have no navigation. `index.css` has several duplicated rule
  blocks and hard-coded colours; two files are named `*.jsx.jsx`; one folder is misspelt `notificaion`.
- **Environment.** Web on Netlify, API on Render free tier (sleeps; a 10-minute ping and a wake-up screen exist), MongoDB Atlas,
  Cloudinary. Local web development talks to the hosted API (data is shared with production).

## Goals / Non-Goals

**Goals:**
- Actions are optimistic, local, and never remount a page; first loads use skeletons.
- One cache of server data, patched in every place a post appears (feed, post page, profile grid).
- A cohesive Threads-like design system with light/dark themes and usable phone navigation.
- Working forgot/reset password in production with free-tier email.
- Correct per-page metadata for browsers, search engines and link-preview crawlers.
- Motion that is smooth, cheap, and respects reduced-motion.

**Non-Goals:**
- Server-side rendering or a framework migration (Next/Remix). Only link-preview HTML is generated at the edge.
- Express 5, React Router "framework mode", Tailwind or Vite major upgrades beyond what the current majors allow.
- New social graph features (follows, DMs, search, hashtags) or new storage providers.
- A custom email domain. A verified single sender at the SMTP provider is enough.

## Decisions

### D1. TanStack Query for server state, replacing the post/profile reducers
Use `@tanstack/react-query` v5: `useInfiniteQuery` for the feed and profile posts, `useQuery` for a post and a profile,
`useMutation` with `onMutate` (optimistic patch) / `onError` (rollback) / `onSettled` (quiet reconcile). A small module
`cache/patchPost.js` applies an updater to a post in **every** cached place it can appear (all feed pages, `["post", id]`,
`["profilePosts", userId]`), so one function keeps the feed, post page and profile consistent. Query keys carry the
signed-in user id so a logout or account switch cannot show another user's `likedByMe`.

- *Why:* caching, request de-duplication, background refetch, retry and optimistic updates are exactly the failure points of
  today's code. Showing cached data instantly on back-navigation gives the "returning to a loaded page" behaviour for free.
- *Alternatives:* (a) keep the reducer but add per-post flags and a normalised store: less new dependency, but we would
  re-implement caching, pagination merge and rollback and re-create today's bugs. (b) SWR: smaller, weaker mutation and
  infinite-list ergonomics. (c) Redux Toolkit/RTK Query: heavier than needed.
- `AuthProvider` stays a React context; `src/api` and its interceptors stay as they are. `PostProvider`, `ProfileProvider`,
  `PostReducer`, `ProfileReducer`, `actions/` and `utils/fetcher/*` are deleted once their consumers are migrated.

### D2. Keyset pagination, additive and backward compatible
`GET /posts` keeps its array response and `limit`, and gains `before=<createdAt ISO>_<id>`. The server sorts by
`createdAt desc, _id desc` and returns posts strictly older than the cursor; the client derives the next cursor from the
last post. `page` remains supported for old clients. A compound index `{createdAt:-1,_id:-1}` is added at startup
(idempotent). This fixes duplicates and skips when posts are published mid-scroll (spec: "Feed pagination is stable").

### D3. Lighter post payloads with `likedByMe`
Add `middleware/optionalAuth.js`: no/malformed token → anonymous; expired → `401 TOKEN_EXPIRED` (so the existing client
refresh runs; a silent downgrade to anonymous would show every post as unliked); valid → `req.user`. The list endpoint
returns per post: author, caption, image, `likesCount`, `likedByMe`, `likes` (≤3 most recent likers, for the avatar
stack), `commentsCount`, no comments. The single-post endpoint returns all comments. Users are fetched in one `$in`
query per response and comment counts with one grouped query per page, replacing per-post/per-like lookups.
`likes` semantics change from "all likers" to "preview"; the only current consumer is the avatar stack, so it is safe to
roll the API out first.

### D4. Optimistic mutations and their edge cases
- **Like:** flip `likedByMe` and `likesCount`, adjust the preview list for the current user. Mutations for the same post
  are serialised with a mutation `scope` keyed by post id, and the request sends the **desired** state
  (`POST /posts/:id/like` is a toggle today; add idempotent `PUT`/`DELETE /posts/:id/like` and keep the toggle for
  compatibility) so double-clicks and retries cannot invert the result.
- **Comment:** insert a temporary comment with a client id into `["post", id]` and bump counts everywhere; replace it with
  the server comment on success; on failure remove it and restore the input text.
- **Delete post/comment:** remove optimistically, restore on error. Confirmation uses a Radix dialog (D7).
- **Edit caption/comment:** patch in place, mark comments `edited` (server sets `updatedAt`, which the client compares with
  `createdAt`).
- Settle with a quiet `invalidateQueries` that refetches in the background without any loading UI.

### D5. Single toast system
`ToastProvider` with a queue, de-duplication by `key` (default: message text) and `useToast()`. Mutations call
`toast.error(...)`; success toasts only for results not visible on screen (policy in spec `loading-and-feedback`).
`useDialog` (state-watching hook) and `ToastDialog`'s timers are removed. Axios errors are mapped once in a helper
(`getErrorMessage`) so wording is uniform. Session-ending errors are swallowed by the interceptor path that already
redirects, so the user sees at most one message.

### D6. Design tokens and theming in Tailwind 4
Define tokens in `index.css` with `@theme` (`--color-bg`, `--color-surface`, `--color-text`, `--color-muted`,
`--color-line`, `--color-accent`, radius and shadow scales) as CSS variables, with a `.dark` override block. Dark variant via
`@custom-variant dark (&:where(.dark, .dark *))`. A tiny inline script in `index.html` sets `class="dark"` and
`color-scheme` from `localStorage` or `prefers-color-scheme` before first paint. The accent stays the current brand pink
(`#e657d2`) for continuity, tuned to meet AA contrast on both surfaces (text on accent buttons uses the on-accent token).
Legacy rules in `index.css` (duplicated `.form-input`, `.login-container`, etc.) are removed; shared patterns become
`@layer components` classes (`.btn`, `.input`, `.card-row`) or small React components.
Font: keep Satoshi (Fontshare) with `preconnect` and a system-font fallback stack so text renders immediately.

*Alternative considered:* a component library (shadcn/ui, MUI). Rejected: the target look is a restrained, custom Threads
style, and Tailwind tokens plus a few primitives are lighter.

### D7. Overlay primitives: Radix for behaviour, `motion` for animation
Use `@radix-ui/react-dialog` (composer, confirm dialogs, bottom sheet, login prompt) and `@radix-ui/react-dropdown-menu`
(post menu, account menu). They provide focus trap, Escape, scroll lock, ARIA and return-focus, which the current
`PortalProvider` and hand-built modals lack. Animation is applied with `motion` (`AnimatePresence` + `forceMount`). The
bottom sheet drag-to-dismiss uses `motion`'s `drag="y"`. `PortalProvider`, `ModalWrapper`, `SuccessDialog`, `CreatedDialog`
and `usePortal*` are removed.

### D8. Motion approach
- **Route transitions:** React Router `viewTransition` prop on `Link`/`navigate`. Use `useViewTransitionState(to)` in the
  feed row so only the clicked post's image gets `view-transition-name: post-image`; the post page image takes the same
  name, giving the shared-element carry-over without duplicate-name errors. CSS for `::view-transition-old/new(root)` sets a
  short fade. Browsers without the API navigate normally.
- **Component motion:** `motion` for the like pop (spring on scale), count roll (`AnimatePresence` on the digit),
  list enter/exit with `layout` for gap closing, toasts and sheets.
- **Reduced motion:** a `MotionConfig reducedMotion="user"` wrapper plus a `@media (prefers-reduced-motion: reduce)` block that
  turns off CSS animations, shimmer and view-transition animation.
- **Cost:** transform/opacity only; `motion` is imported from `motion/react` for tree-shaking and loaded with the main chunk
  (feed needs it); heavier, rarely used pieces (composer, edit-profile) are code-split with `React.lazy`.

### D9. Routes and gating
- Public: `/`, `/post/:id`, `/profile/:id`, `/login`, `/register`, `/forgot-password`, `/reset-password`.
- Private: `/create-post`, `/edit-profile`, `/notification`.
- `/post-details/:id` redirects to `/post/:id` (existing shared links keep working).
- `SideBarRoutes` becomes `AppShell`: signed-in → icon rail / bottom tab bar; signed-out → slim top bar with Log in / Sign up.
- Auth-gated actions call `requireAuth(intent)`; if signed out it opens the login prompt carrying `location` so login (and
  the demo login) returns to it. Login success goes to the saved location or `/` (it currently goes to edit-profile).
- `GET /users/:id` returns `email` only to the user themself.

### D10. Password reset
- **Token:** 32 random bytes (hex) from `crypto.randomBytes`; store `sha256(token)` with `type: "password-reset"`, `userId`,
  `expiresAt = now + 1h`. Creating one deletes the user's earlier reset tokens. Verification hashes the submitted value and
  looks it up by hash; the value must match `/^[a-f0-9]{64}$/` before any query.
- **Link:** `${WEB_APP_URL}/reset-password#token=<token>`. The fragment is never sent to servers or in `Referer`, so Netlify,
  CDN and proxy logs never see it; the page reads it, then removes it from the address bar.
- **Mail:** `libs/mailer.js` wraps `nodemailer` SMTP. Settings: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
  `MAIL_FROM`, `WEB_APP_URL`, all optional at boot. The documented free default is Brevo's SMTP relay (about 300 messages/day,
  verify one sender address, no domain needed); any SMTP works. Without SMTP in production the request returns
  `503 EMAIL_UNAVAILABLE` and the UI says so; in non-production the link is printed to the server console instead of sent.
- **Abuse limits:** `/auth/forgot-password` and `/auth/reset-password` get their own IP limiter (10 per 15 minutes,
  separate from the login group so one cannot starve the other); a per-account cap of 3 tokens per hour is counted from stored tokens (so it survives restarts) and
  silently skips sending beyond it.
- **No enumeration:** unknown email, demo account, over-cap and success all return the same 200 body. To hide the send
  latency, non-sending paths wait a short fixed pad (about 600 ms) before answering. A provider error for a real account
  returns 503; this only differs during provider outages, which an attacker cannot induce, and is accepted so users are
  not told an email is coming when it is not.
- **Completion:** `reset-password` validates length ≥ 6 (same rule as signup/password change), hashes the password,
  deletes all reset tokens for the user and calls `Token.deleteRefreshTokensForUser`, so old sessions die.
- **Client:** `/forgot-password` (email form, success state), `/reset-password` (new + confirm, invalid-link state), login
  link and a "Password updated" banner on login. The password-strength indicator is reused.

*Alternatives:* Resend (excellent API, but sending to arbitrary users needs a verified domain, which the project does not
have); SendGrid/Mailgun (free tiers are shorter-lived or need a card); Gmail SMTP with an app password (works but ties the
app to a personal account and has a strict daily cap). The SMTP abstraction keeps the choice swappable.

### D11. SEO and link previews
- **Verified behaviour (changed during implementation):** React 19 puts its `<title>` before an existing static one but leaves a static `<meta name="description">` *ahead* of its own, so two descriptions would be in `<head>`. The static defaults are therefore removed at start-up (`removeStaticSeo`), and each page then owns its tags. They stay in the HTML for crawlers without JavaScript.
- **In the SPA:** a `<Seo>` component renders React 19's native `<title>`, `<meta>`, `<link>` and a JSON-LD
  `<script type="application/ld+json">` (hoisted to `<head>`), driven by the same data the page already loaded. `index.html`
  carries the full default set (description, canonical, OG/Twitter, theme-color, icons, manifest) so crawlers without
  JavaScript still get sensible tags. No `react-helmet` needed.
- **Crawler previews:** `netlify/edge-functions/link-preview.ts` runs on `/post/*`, `/post-details/*` and `/profile/*`. If
  the `User-Agent` matches known preview/search bots it fetches the entity from the API (4 s timeout), fills the OG/Twitter/
  title/description/canonical block of `index.html` (delimited by `<!--seo:start-->`/`<!--seo:end-->`, values HTML-escaped)
  and returns it. Any failure, or a normal browser, falls through to `context.next()` so the user never sees an error. The
  API base comes from an `API_BASE_URL` Netlify environment variable with the production URL as the built-in fallback
  (build-time `netlify.toml` variables are not visible to edge functions).
- **Images:** Cloudinary URLs get `c_fill,w_1200,h_630,q_auto,f_jpg` inserted after `/upload/` for `og:image`. A static
  `public/og-default.png` (1200x630) is the fallback.
- **Sitemap and robots:** `public/robots.txt` (static); `/sitemap.xml` from `netlify/edge-functions/sitemap.ts`, listing
  static public pages plus the latest ~200 posts, and falling back to static pages if the API is asleep. It is cached for an
  hour (`Cache-Control: public, max-age=3600`).
- **Indexing:** `<Seo noindex />` on private/utility pages, plus `X-Robots-Tag` headers for `/edit-profile`, `/notification`,
  `/create-post`, `/reset-password` in `netlify.toml`.
- **Canonical origin:** `VITE_SITE_URL` (default `https://photobooth-hub.netlify.app`) for canonical, `og:url`, manifest and
  JSON-LD; the edge functions use the request origin.

*Alternative considered:* a prerender service (Prerender.io) or Netlify's prerendering add-on. Rejected: third-party
dependency and cost for a two-route problem the edge function solves.

### D12. Feed and shell UI structure
`AppShell` → `NavRail` (≥768px) / `TabBar` (<768px) / `TopBar` (signed-out). `FeedColumn` is a 640px max-width column.
`PostRow` (avatar column + content column), `PostActions`, `PostMenu`, `ReplyRow`, `Composer` (Radix dialog; sheet on
phones, dialog on wide screens; `/create-post` renders the same component full-page), `Skeleton` variants. The notification
badge uses `GET /notifications/unread-count` polled every 60 s and on window focus via Query. Notifications get
`POST /notifications/read-all`. Infinite scroll keeps the IntersectionObserver but observes a sentinel with a 600px
`rootMargin`, and stops on `hasNextPage === false`. Image elements carry `width`/`height` or an aspect-ratio from the post
image dimensions so there is no layout shift (Cloudinary returns `width`/`height` at upload; store them on new posts, fall
back to a 4:5 box for older posts).

### D13. Dependencies and tooling
Add `@tanstack/react-query`, `motion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu` (web), `nodemailer` (api).
Add Vitest + Testing Library (web) and `node:test` (api, no new dependency) for the logic that carries the risk: optimistic
patch/rollback, cache patching, token hashing/expiry, no-enumeration responses, cursor pagination, link-preview HTML
injection. Run `npm outdated` and apply minor/patch updates (React 19.x, react-router 7.x, axios, vite 6.x, express 4.x,
mongodb 6.x); no major-version jumps.

## Risks / Trade-offs

- **Large UI rewrite touches most web files** → Do it in vertical slices that each leave the app working (tokens/shell →
  data layer → feed → post page → profile/notifications → auth pages → motion → SEO), and keep the build and lint green after
  each slice.
- **Render cold start vs. crawlers and the edge function** (preview fetch may time out) → 4 s timeout with default-tag
  fallback; the existing 10-minute ping keeps the API warm; previews from default tags are acceptable degradation.
- **Edge function cost on Netlify's credit-based free plan** → Scope it to three path patterns, return fast for non-bot
  user agents, and cache the sitemap. If usage proves high, the fallback is to drop the edge function and keep default tags.
- **View transitions are not universal** (Firefox support lags) → Treated as progressive enhancement; spec requires a
  graceful fallback.
- **SMTP deliverability on a shared relay** (mail may land in spam; sender must be verified) → Provide setup steps in the API
  README, send plain-text plus HTML, short subject, no remote images; the owner must verify the sender before the feature
  works in production.
- **Semantics change of `likes` and removal of comments from the list payload** → Roll the API out first; the old web bundle
  only used `likesCount`, `commentsCount` and the avatar stack, which keep working.
- **Optional auth turns expired tokens on public reads into a 401** → Intended (client refreshes once and retries); covered by
  a test, including that anonymous browsing with a stale stored session still works once the refresh fails and the session ends.
- **Making post and profile pages public** exposes the existing public API data in the UI → Email stripped from public user
  payloads; the profile page hides edit controls for non-owners.
- **Local development uses production data** (per the project's setup) → Verification that creates or deletes data uses the
  demo account or a throwaway account; password-reset testing runs the API locally against `photobooth_dev` with SMTP
  settings (or the dev console fallback), not against production.
- **Radix and `motion` add bundle weight** → Measure the production build; target initial JS ≤ 250 KB gzipped with the
  composer and edit-profile code split out.

## Migration Plan

1. **API first (additive, backward compatible):** new endpoints and fields, optional auth, cursor param, reset hardening,
   mailer, indexes. Deploy to Render. Set `SMTP_*`, `MAIL_FROM`, `WEB_APP_URL` in Render (owner action; verify the sender at the
   SMTP provider). Until set, reset requests return `503 EMAIL_UNAVAILABLE`.
2. **Web + edge functions:** deploy to Netlify, then check previews with the platform debuggers and run a Lighthouse pass
   (SEO ≥ 95, accessibility ≥ 95 on the feed and post pages).
3. **Search engines:** submit `/sitemap.xml` in Search Console (owner action, optional).
4. **Rollback:** revert the web commit to restore the old UI (the API stays compatible with it). Reset endpoints can be
   disabled by unsetting `SMTP_*` (requests then return 503). Nothing here changes stored data shapes except `tokens` reset
   records, which are short-lived; new posts gain optional `width`/`height` fields.
5. **Release control:** nothing is pushed to the remote until the owner explicitly asks; commits stay local.

## Open Questions

- Which sender address will be verified at the SMTP provider (affects only `MAIL_FROM` and README wording)?
- Whether to add a custom domain later (would let `og:url`, the sitemap and email links move without code changes through
  `VITE_SITE_URL` and `WEB_APP_URL`).
