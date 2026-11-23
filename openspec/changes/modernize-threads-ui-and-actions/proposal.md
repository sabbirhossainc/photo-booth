# Proposal

## Why

The app works, but it does not feel like a modern social product, and several everyday actions are broken or
disruptive. Every like, comment or delete sets one shared `loading` flag that unmounts the whole feed behind a
full-screen spinner, throws the user back to the top, and fires a toast for every click. The like button never shows
whether you liked a post. The login page has no "Forgot password" path (the API endpoint exists but is switched off in
production because there is no way to send email). Pages have a single static title, no social-share metadata, and
shared post links show a generic card. The layout is a fixed desktop sidebar with no navigation at all on phones.

This change brings the look and behaviour in line with Threads: a clean, content-first, mobile-first layout with fast,
optimistic interactions and smooth motion, plus the missing account-recovery and SEO foundations.

## What Changes

- **Threads-style UI refresh.** New design tokens (colour, type scale, radius, spacing), light and dark themes, a
  centred ~600px feed column, a slim icon rail on desktop and a bottom tab bar on mobile, thread-style post rows
  (avatar column, name and time, rounded media, icon action row, reply and like counts), thread-style replies, and
  a composer opened from the feed. Existing pages (login, register, profile, edit profile, notifications, post
  details, create post, 404) are restyled to match.
- **Fix the loading model.** Remove the global `loading` flag that gates pages. Actions (like, comment, delete, edit)
  become local and optimistic and never unmount the feed. Full-screen spinners are replaced by skeletons for the first
  load of a page only. Feed scroll position, loaded pages and open threads survive any action.
- **Make every action work properly.** Like and unlike with a visible "liked" state and instant count; add a comment
  with immediate insertion; edit and delete your own comments; edit a caption and delete your own post (menu on the
  post); share via the native share sheet with a copy-link fallback; poke/notification read state (mark read, unread
  dot); follow-through for auth-gated actions (a logged-out visitor is asked to log in, then returned to what they
  were doing). One toast system with a queue; success toasts only where the result is not already visible.
- **Forgot and reset password.** "Forgot password?" on the login page, a request screen, an emailed one-hour
  single-use link, and a reset screen. The API sends email through SMTP (Brevo's free SMTP relay is the documented
  default), stores only a hash of the token, ends all of the user's sessions after a reset, and never reveals whether
  an email is registered. **BREAKING (spec level):** the production 501 on the reset endpoints and the rule that the
  client must not offer "forgot password" are removed.
- **SEO and sharing metadata.** Per-route title, description, canonical URL, Open Graph and Twitter Card tags (React 19
  native head tags), JSON-LD, web app manifest, theme colour, icons, a default 1200x630 share image, `robots.txt` and a
  sitemap. Post and profile pages become publicly readable so they can be shared and indexed. A Netlify edge function
  injects the correct Open Graph tags for post and profile URLs for link-preview crawlers, which do not run JavaScript.
  Private and utility pages are `noindex`.
- **Smooth, Threads-like motion.** Route transitions through React Router's view transitions, a spring pop on like,
  animated count changes, enter and exit animation for comments and toasts, a bottom-sheet composer and menus, skeleton
  shimmer, and press feedback. All motion is disabled or reduced under `prefers-reduced-motion`.
- **Project upgrades.** Add the `motion` animation library; replace `useDialog`-driven toasts with a toast provider;
  split the single post reducer into a feed store with per-post updates; add optional-auth `likedByMe` and lighter
  list payloads to the posts API; add `nodemailer`; refresh dependencies that have security or React 19 compatibility
  updates; fix the broken `*.jsx.jsx` file names and the `notificaion` folder typo.

## Capabilities

### New Capabilities
- `post-interactions`: like, comment, edit and delete behaviour for posts and comments, including optimistic updates,
  rollback on failure, persistence of feed state, and the post list payload (`likedByMe`, counts, previews).
- `loading-and-feedback`: when loading indicators, skeletons and toasts may appear, so actions never replace the page
  with a spinner and feedback stays proportionate.
- `password-reset`: requesting and completing a password reset by email, including token handling, session revocation
  and the login-page entry point.
- `seo-and-sharing`: page metadata, Open Graph and Twitter cards, structured data, crawler-facing previews, robots and
  sitemap, indexing rules, and public access to shareable pages.
- `app-shell-design`: the visual system and responsive layout (tokens, light and dark themes, navigation rail and tab
  bar, post and reply presentation, accessibility baseline).
- `motion-transitions`: route, component and gesture animation rules, and reduced-motion behaviour.

### Modified Capabilities
- `api-security`: remove the requirement "Password reset by email is off in production" (reset is now supported and
  covered by `password-reset`); add rate limiting for the reset endpoints.

## Impact

- **Web (`apps/web`):** most components under `src/components`, `src/pages`, `src/providers`, `src/reducers`, `src/hooks`;
  new `Seo`, toast, theme, skeleton and motion modules; `index.html`, `public/` assets, `index.css` rewritten around
  tokens; new routes (`/forgot-password`, `/reset-password`, `/post/:id`) with redirects from old ones.
- **API (`apps/api`):** `routes/auth.js` (remove production gate), `controllers/authController.js`, `models/Token.js`
  (hashed reset tokens), new `libs/mailer.js`, optional-auth middleware, `controllers/postController.js` (list payload,
  batched user lookups), `config/env.js` (new optional SMTP and `WEB_APP_URL` settings), `index.js` (rate limit).
- **Hosting:** new `netlify/edge-functions/` for link previews and sitemap; `netlify.toml` updated; new environment
  variables on Render (`SMTP_*`, `MAIL_FROM`, `WEB_APP_URL`) that the owner must set; a verified sender address at the
  SMTP provider.
- **Dependencies:** add `motion` (web), `nodemailer` (api); minor/patch updates elsewhere.
- **Specs:** `api-security` loses one requirement; six capabilities are added.
- **Out of scope:** following users, direct messages, image editing or filters, video, push notifications, search,
  hashtags, social login, server-side rendering of the whole app, and moving off Netlify, Render, Atlas or Cloudinary.
