# Tasks

Notes for whoever applies this: local web development talks to the hosted API (shared with production), so use the demo
account or a throwaway account for anything that creates or deletes data. Commit locally per group; never push without an
explicit instruction from the owner.

## 1. API: posts payload, optional auth and pagination

- [x] 1.1 Replace the placeholder `test` script in `apps/api/package.json` with `node --test`, add `middleware/optionalAuth.js` (no or malformed token → anonymous, expired → 401 `TOKEN_EXPIRED`, valid → `req.user`) and a `node:test` file covering the four cases; verify `npm test -w apps/api` passes
- [x] 1.2 Add batch helpers (`User.findByIds`, `Comment.countByPosts`, likers-preview lookup) and rewrite the list shaping so one response uses a fixed number of queries; verify with a test that stubs `db` and asserts the query count does not grow with the number of posts
- [x] 1.3 Change `GET /posts` to return `likes` (≤3 recent likers), `likesCount`, `likedByMe`, `commentsCount` and no comments; keep `GET /posts/:id` returning full comments plus `likedByMe`; verify with API tests for anonymous and signed-in requests
- [x] 1.4 Add `before=<createdAt>_<id>` keyset pagination (sort `createdAt desc, _id desc`, keep `page` working), add the `{createdAt:-1,_id:-1}` index in `ensureIndexes`; verify with a test that inserts a post between two page requests and sees no duplicate or skipped post
- [x] 1.5 Add idempotent `PUT /posts/:id/like` and `DELETE /posts/:id/like` (keep the toggle `POST`), returning `{ liked, likesCount }`; verify repeated calls leave the same state and notify the author only on the first like
- [x] 1.6 Include `width` and `height` in post creation (validated numbers, optional) and in responses; verify old posts without them still serialise
- [x] 1.7 Make `GET /users/:id` return `email` only when the requester is that user (use `optionalAuth`); verify with tests for anonymous, other user and self
- [x] 1.8 Add `GET /notifications/unread-count` and `POST /notifications/read-all` (own notifications only); verify with tests and that another user's notifications are untouched
- [x] 1.9 Update `apps/api/README.md` with the changed payloads, new endpoints and the cursor parameter; verify every documented endpoint appears in `routes/`

## 2. API: forgot and reset password

- [x] 2.1 Add `nodemailer` and `libs/mailer.js` (SMTP from env, plain-text and HTML body, dev console fallback only when not in production, `EMAIL_UNAVAILABLE` error when unconfigured); verify with a unit test using nodemailer's JSON transport and one asserting no sending in dev
- [x] 2.2 Extend `config/env.js` with optional `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM`, `WEB_APP_URL` and update `.env.example`; verify the API still boots with none of them set
- [x] 2.3 Rework `Token` reset handling: random 32-byte token, store only its SHA-256, one active token per user, 1-hour expiry, hash-lookup verification, format check before querying; verify with tests for hashing at rest, expiry, reuse, and replacement by a second request
- [x] 2.4 Rewrite `forgotPassword`: identical 200 body for registered, unknown, demo and over-cap (3/hour counted from stored tokens) emails, fixed latency pad on non-sending paths, 503 `EMAIL_UNAVAILABLE` when mail cannot be sent, no token in logs; verify with tests that compare responses and assert nothing is logged or sent for the demo and unknown cases
- [x] 2.5 Rewrite `resetPassword`: validate token and length ≥ 6, update the password, delete all reset tokens, revoke every refresh token for the user; verify with a test that an old refresh token gets 401 afterwards and the link cannot be reused
- [x] 2.6 Remove the production 501 gate in `routes/auth.js` and give the two endpoints their own rate limiter (10 per window, separate from login) in `app.js`, splitting the Express app out of `index.js` so it can be tested; verify a test that the 11th request in a window gets 429
- [x] 2.7 Document the SMTP setup (Brevo free relay steps, sender verification, env names) in `apps/api/README.md`; verify by following the flow against a local API (dev database) with the console fallback; the one real send to a test inbox needs the owner's SMTP account and is listed under Workflow follow-up

## 3. Web foundations: dependencies, tokens, theming and tooling

- [x] 3.1 Add `@tanstack/react-query`, `motion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, Vitest and Testing Library to `apps/web`; run `npm outdated` and apply minor/patch updates only; verify `npm install`, `npm run build` and `npm run lint` pass
- [x] 3.2 Rewrite `index.css` around `@theme` tokens, dark variant, base typography, `.btn`/`.input`/surface classes and a reduced-motion block; remove the duplicated legacy rules and keep only the still-referenced ones in one marked LEGACY block that each page migration deletes from (group 10 checks it is empty); verify no page references a removed class (grep) and the build passes
- [x] 3.3 Add the pre-paint theme script to `index.html`, a `ThemeProvider` with System/Light/Dark and a toggle hook; verify with a unit test of the resolution logic and by loading with the OS set to dark (no light flash)
- [x] 3.4 Rename `CommentDelete.jsx.jsx`, `PostDelete.jsx.jsx`, `notificaion/` and `RightSIde.jsx` and fix imports; verify the build and lint pass
- [x] 3.5 Create the logo set (light/dark, mark and wordmark), default avatar, favicon set and `og-default.png` (1200x630, generated once from an SVG with a throwaway script, not a runtime dependency); verify file sizes and that the dark theme logo is visible
- [x] 3.6 Configure Vitest (jsdom, `test` script) and add a smoke test; verify `npm test -w apps/web` passes

## 4. Web: data layer, toasts and shared primitives

- [x] 4.1 Add `QueryClientProvider` with sensible defaults (stale time, no refetch-on-focus storms, retry only for network and 5xx); key queries by signed-in user id and clear the cache on session end; verify with a test that logging out empties cached posts
- [x] 4.2 Add `getErrorMessage(error)` mapping axios errors to short user messages; verify with unit tests for network, 400, 403, 404, 429 and 5xx
- [x] 4.3 Implement `ToastProvider`/`useToast` (queue, de-duplication, auto close, error stays longer, animated, `aria-live`) and mount it; `ToastDialog`, `useDialog` and `PortalProvider` stay until their last consumer is migrated and are deleted in 6.8/10.1; verify with component tests for stacking and de-duplication
- [x] 4.4 Implement `Dialog`, `Sheet` and `Menu` primitives on Radix with `motion` animation, focus return and Escape; verify with tests that focus moves in, stays inside and returns on close
- [x] 4.5 Implement `Skeleton` components (post row, reply, profile header, grid) and the shimmer animation; verify visually in both themes and that shimmer is off under reduced motion
- [x] 4.6 Implement `cache/patchPost.js` (update or remove a post in every feed page, `["post", id]` and `["profilePosts", userId]`) and `requireAuth` with return-to-location; verify with unit tests covering a post present in all three places and in none

## 5. Web: app shell and navigation

- [x] 5.1 Build `AppShell` with `NavRail` (≥768px), bottom `TabBar` (<768px, safe-area aware) and signed-out `TopBar`; add the unread badge from `GET /notifications/unread-count` (60 s poll plus focus refetch); verify at 1440, 768, 390 and 320 px widths and that no page needs horizontal scroll
- [x] 5.2 Make `/post/:id` and `/profile/:id` public, move `/post-details/:id` to a redirect, and add `/forgot-password` and `/reset-password` routes; verify signed-out access, the redirect, and that private routes still redirect to login with the return location saved
- [x] 5.3 Add a skip-to-content link, `aria-current` on the active nav item, visible focus rings and 44 px touch targets; verify with keyboard-only navigation and an automated accessibility check (axe) on shell, feed and login
- [x] 5.4 Wrap the app in `MotionConfig reducedMotion="user"` and lazy-load rarely used routes (edit profile, composer); verify the production build splits those chunks

## 6. Web: feed, post page and actions

- [x] 6.1 Build `PostRow` (avatar column, name, relative time, rounded media with reserved aspect ratio, icon actions, reply and like counts) and `FeedColumn`; verify visually in both themes and with a tall, wide and square image
- [x] 6.2 Rebuild the feed with `useInfiniteQuery` using the keyset cursor, skeleton first load, inline error with Retry, and "no more posts" end state; remove the full-page `Loading` gate from `HomePage`; verify scroll position and loaded pages survive like, comment and delete, and that open post → back shows cached posts instantly
- [x] 6.3 Implement optimistic like with the heart pop and rolling count (scoped per post, desired-state requests); verify tests for like, unlike, rapid presses, server failure rollback, and `likedByMe` after reload
- [x] 6.4 Implement comments: optimistic add from feed and post page (Enter and send button, disabled when empty, restore text on failure), thread-style reply rows with the connecting line; verify tests for add, empty, failure and count updates in feed, post page and profile
- [x] 6.5 Implement owner actions: post menu (edit caption, delete with confirmation), comment edit and delete with the "edited" marker; verify others never see the controls, and that deleting from the post page returns to the feed
- [x] 6.6 Implement share (native share sheet, clipboard fallback with a full URL and a "Link copied" toast); verify both paths with mocked `navigator.share`/`clipboard`
- [x] 6.7 Build the post page (public) with the large image, replies, composer row, "More from this author" from `GET /posts/user/:id`, skeleton and error states; verify signed-out view and the login prompt returning to the same post after login
- [x] 6.8 Remove `PostProvider`, `PostReducer`, `actions/` and `utils/fetcher/*` once nothing imports them; verify `grep` finds no references and the build and lint pass
- [x] 6.9 Audit every toast call against the policy (no success toast for like, comment or delete); verify by exercising each action with the network tab open and confirming only failures and non-visible results toast

## 7. Web: composer, profile, notifications and account pages

- [x] 7.1 Build the `Composer` (sheet on phones, dialog on wide screens, full page at `/create-post`) with image picker and preview, 5 MB and type checks, caption counter, busy Post button, and new post inserted at the top of the feed; verify publish, no-image error and oversized-file error
- [x] 7.2 Restyle the profile page (public) with cached query, skeletons, post grid, real post count, owner-only edit button and no email for visitors; verify as owner, as another user and signed out
- [x] 7.3 Restyle edit profile and password change in the new system, keeping all current behaviour and the demo-account protection; verify avatar change, bio edit and the 403 demo case
- [x] 7.4 Restyle notifications with unread markers, mark-read on open, "Mark all as read", links to posts and profiles, and enter animation; verify the badge clears and a read item stays read after reload
- [x] 7.5 Restyle login, sign up and not-found into the shared auth layout; login success returns to the saved location or `/`, "Try the demo" does the same; verify the redirect, the demo flow, and that the busy states block double submit
- [x] 7.6 Build `/forgot-password` and `/reset-password` (fragment token, confirm field, strength meter, invalid-link state, "Password updated" banner on login) and add the "Forgot password?" link to login; verify with component tests and an end-to-end run against a local API using the dev console fallback
- [x] 7.7 Add Vitest tests for the login-return flow and the forgot/reset forms (validation, success, 503 message, invalid link); verify they pass

## 8. Web: motion and transitions

- [x] 8.1 Enable `viewTransition` on post and profile links and `navigate` calls, add `useViewTransitionState` to give only the clicked image the shared name, and add the root fade CSS; verify the image carries over in Chrome and that Firefox navigates normally
- [ ] 8.2 Add list enter/exit and layout animation for comments, notifications and new posts, plus toast, sheet and menu motion; verify deletes collapse smoothly without layout jumps
- [x] 8.3 Add press/hover feedback utilities and image fade-in; verify feedback starts within one frame of input
- [ ] 8.4 Verify reduced motion by enabling the OS setting and exercising like, navigation and the composer; confirm no pop, slide, shimmer or image carry-over occurs
- [x] 8.5 Profile the feed with browser performance tools while scrolling and liking; verify no long tasks over 50 ms from animation and that animated properties are transform/opacity only

## 9. SEO, metadata and link previews

- [x] 9.1 Write the full default head in `index.html` (description, canonical, OG, Twitter, theme-color, icons, manifest, `lang`, seo marker comments) and `public/manifest.webmanifest`, `robots.txt`; verify with a view-source check and the manifest validator in dev tools
- [x] 9.2 Implement the `Seo` component (title pattern, description, canonical from `VITE_SITE_URL`, OG/Twitter, `noindex`, JSON-LD) and use it on every page with data-driven values for posts and profiles; verify with unit tests of the tag builder and by inspecting `document.head` on each route
- [x] 9.3 Add `WebSite` JSON-LD on home and `SocialMediaPosting` on post pages; verify with unit tests that the JSON-LD matches the visible post and cannot break out of its script tag (the Google Rich Results check needs a deployed URL and is listed under Workflow follow-up)
- [x] 9.4 Write `netlify/edge-functions/link-preview.ts` (bot UA match, API fetch with 4 s timeout, Cloudinary 1200x630 transform, escaped substitution between the seo markers, fall-through on any failure) with Deno tests for escaping, missing post, timeout and non-bot requests; verify tests pass
- [x] 9.5 Write `netlify/edge-functions/sitemap.ts` (static pages plus latest ~200 posts, static-only fallback, hourly cache header); verify the XML validates and the fallback works with the API unreachable
- [x] 9.6 Update `netlify.toml` (edge function paths, `X-Robots-Tag` for private routes, security headers, long cache for hashed assets, `API_BASE_URL` documented); verify the file parses as TOML and the ignore rule covers `netlify/` (the `curl -I` header check needs a deployed URL and is listed under Workflow follow-up)
- [ ] 9.7 Verify previews end to end on a deploy preview with Facebook Sharing Debugger, Twitter/X card preview, LinkedIn Post Inspector and a chat app for a post, a profile and the home page; record results in the PR notes
- [ ] 9.8 Run Lighthouse (mobile) on home, a post and login; verify SEO ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95 and fix findings

## 10. Cleanup, documentation and integration checks

- [x] 10.1 Delete unused components, assets, CSS and dependencies left by the migration; verify the LEGACY block in `index.css` and `dialog.css` are gone, `npm run build` size report shows initial JS ≤ 250 KB gzipped and `npm run lint` is clean in both workspaces
- [x] 10.2 Update `README.md`, `apps/api/README.md`, `apps/web/.env.example` (`VITE_SITE_URL`) and the OpenSpec-facing notes in `exploration.md` that are now obsolete; verify the documented setup commands work from a clean clone
- [ ] 10.3 Run the full manual regression on the demo account at 1440 and 390 px: signed-out browse, login redirect, like/unlike, comment add/edit/delete, post create/edit/delete, share, notifications, profile edit, logout, forgot/reset password, 404; verify against every scenario in the six new specs and the `api-security` delta
- [x] 10.4 Run `openspec validate modernize-threads-ui-and-actions --strict` and the API and web test suites; verify all pass

## Workflow follow-up

- Checks that need a deployed URL (cannot be done before pushing): previews for a post, a profile and the home page in the
  Facebook Sharing Debugger, X card preview, LinkedIn Post Inspector and a chat app (task 9.7); `curl -I` header check
  and Google's Rich Results test on a deploy preview; Lighthouse on home, a post and login, target 95 or more (task 9.8).
- Checks that need the OS setting or a person: switching the system to reduced motion and exercising like, navigation and the
  composer (task 8.4); a visual pass over delete and add animations (task 8.2); the full manual regression on both widths
  (task 10.3).

- Owner actions before the reset feature works in production: create the SMTP account (for example Brevo), verify the
  sender address, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `WEB_APP_URL` on Render, and
  optionally set `API_BASE_URL` on Netlify.
- Done locally (2026-11-23): the forgot/reset flow was run against a local API and the dev database with a local SMTP
  catcher in place of Brevo. The API sent through its normal SMTP path; the email (plain text and HTML, from the
  `MAIL_FROM` address) carried a `/reset-password#token=…` link; the link worked once, the old password then failed and
  the new one worked, and a second use was refused. Still open: one real send through the owner's SMTP account (delivery,
  spam placement, verified sender), which is Step 8 of `instructions.md`.
- Push only when the owner explicitly asks. After deployment, archive the change with the OpenSpec archive workflow so the
  new capabilities are merged into `openspec/specs/` and the `api-security` requirement is removed.
