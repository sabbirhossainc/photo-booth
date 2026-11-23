# Photo Booth: Codebase Exploration

> **Historical.** These findings describe the app as it was on 2026-11-22. The loading, toast, liked-state and
> routing problems below were fixed by the `modernize-threads-ui-and-actions` change; the shared `loading` flag, the
> post reducer and `useDialog` no longer exist. See the README for how the web app works now.

Findings from a full read-through of the frontend (`src/`) and the backend (`backend/`) on 2026-11-22.
Nothing was changed while exploring.

**Context:** the root `.gitignore` excludes `backend/`, and the backend README describes it as a ready-made API
"for students learning ReactJS". This document treats the backend as a fixed contract and the frontend as the code
being worked on. Backend issues are listed separately in case it can be changed.

---

## 1. System overview

```
+---------------------------- FRONTEND (Vite + React 19) -----------------------------+
|                                                                                     |
|  BrowserRouter > PortalProvider > AuthProvider > PostProvider > App                 |
|                                     |               |                               |
|                       auth (localStorage        one global reducer:                 |
|                        "auth:cred")             posts[], post, loading, error,      |
|                                                 success  <-- shared by EVERY page   |
|                                                                                     |
|  Routes:                                                                            |
|   SideBarRoutes (adds ProfileProvider + SideBar only when logged in)                |
|     |-- "/"                  HomePage  (public, infinite scroll)                    |
|     +-- PrivateRoutes                                                               |
|          |-- /profile/:id        ProfilePage                                        |
|          |-- /edit-profile       ProfileEditPage (+ PasswordReset)                  |
|          |-- /create-post        PostCreatePage                                     |
|          |-- /post-details/:id   PostDetailsPage                                    |
|          +-- /notification       NotificationPage                                   |
|   /login, /register, *                                                              |
|                                                                                     |
|  useAxios() --> attaches interceptors to ONE shared axios instance, per caller      |
+--------------------------------------------+----------------------------------------+
                                             | Bearer accessToken (2 min)
                                             | refreshToken (20 min, rotating)
                                             v
+---------------------------- BACKEND (Express 4 + NeDB) ----------------------------+
|  /api/auth   /api/users   /api/posts   /api/notifications      /uploads (static)   |
|     |            |            |               |                                    |
|  controllers -> models (static classes) -> promisified NeDB files in data/*.db     |
|  users | posts(likes:[userId]) | comments | notifications | pokes | tokens         |
+------------------------------------------------------------------------------------+
```

### Tech stack

| Layer | Stack |
|---|---|
| Frontend | React 19, React Router 7, Vite 6, Tailwind 4, axios, react-hook-form |
| Backend | Express 4, NeDB (file-based), JWT (access + refresh), bcrypt, multer |
| Config | `VITE_SERVER_BASE_URL` in root `.env`; backend defaults to port 3000 |

---

## 2. Which endpoints the frontend uses

| Endpoint | Used? | Notes |
|---|---|---|
| `POST /auth/login`, `/auth/signup`, `/auth/refresh-token` | yes | Signup returns tokens, but the UI throws them away and sends the user to log in again |
| `POST /auth/logout` | **no** | Logout only clears localStorage; the refresh token stays valid on the server |
| `POST /auth/forgot-password`, `/auth/reset-password` | **no** | A constant is defined, but there is no screen |
| `GET /posts?page&limit`, `GET /posts/:id`, `POST /posts`, `DELETE /posts/:id` | yes | |
| `POST /posts/:id/like`, `POST /posts/:id/comment`, `DELETE /posts/comment/:id` | yes | |
| `PATCH /posts/:id`, `PATCH /posts/comment/:id` | **no** | No way to edit a post or comment |
| **`GET /posts/user/:userId`** | **no** | **This one endpoint would fill the profile grid, the post count and "More posts from X"; all three are static placeholders today** |
| `GET /users/:id`, `PATCH /users/me`, `/me/avatar`, `/me/password` | yes | |
| `POST /users/:id/poke` | **no** | The backend sends poke notifications, but the UI hides them |
| `GET /notifications` | yes | |
| `PATCH /notifications/:id/read` / `unread` | **no** | `isRead` is never shown |

---

## 3. What's broken right now (uncommitted changes)

```
git status:  D src/assets/logo-2.svg     D public/logo-2.svg
             ?? src/assets/logo-filled.svg ?? public/logo.svg

still imported:
  src/components/common/SideBar.jsx:2      import ... "../../assets/logo-2.svg"
  src/pages/RegistrationPage.jsx:3         import ... "../assets/logo-2.svg"
  index.html:5                             href="/logo-2.svg"
```

`App.jsx` imports `RegistrationPage` directly, so the missing file stops the whole app from loading, not just one
page. It looks like `logo-2` was renamed to `logo-filled` and these three references weren't updated.

---

## 4. Two design problems behind most of the bugs

### A. One shared `loading` flag empties the feed

```
User scrolls to post #25 and taps Like
   |
   v
LikeAction: dispatch(DATA_FETCHING)  --> global loading = true
   |
   v
HomePage: if (state.loading) return <Loading/>
   |        ==> PostsFeed UNMOUNTS (page=4, hasMore, scroll position all lost)
   v
fetchPostDetails(id)   (sets state.post, which the feed doesn't use)
fetchAllPost()         GET /posts  (page 1 only) --> posts = 10 items
   |
   v
loading = false --> PostsFeed remounts with page=1 --> fetches page 1 again
   |
   v
Result: the user is back at the top and posts 11-25 are gone.
        The heart never fills either: nothing works out "liked by me".
```

Adding a comment and deleting a post or comment go through the same cycle.

Toasts have a related problem: every `SinglePost` mounts around four `useDialog` hooks that all watch the shared
`state.success`. On top of that:

- `useDialog` only fires once per component, because `modalOpened` is never reset.
- `ToastDialog`'s 3-second timer closes whatever the single portal is showing by then, which can be a different dialog.

### B. The token-refresh logic

```
access token: 2m  |  refresh token: 20m, single-use (rotated on each refresh)

useAxios() is called by ~20+ components on the feed
   --> each one adds its own interceptor pair to the same `api` instance

On an error response:
  401 OR 400  &&  !_retry  --> refresh --> retry
                                  |
                                  +-- refresh fails --> reject (no logout!)
  401/403 --> logout   <-- only reached after a retry has already been tried
```

What goes wrong:

- **400 is treated as an expired token.** An empty comment, or "Current password is incorrect", triggers a refresh
  and rotates the tokens for no reason.
- **Concurrent 401s race.** Two requests both refresh with the same token. The first one rotates it, so the second fails.
- **A refresh failure leaves the app stuck.** After about 20 minutes idle, `auth.accessToken` still exists, so
  `PrivateRoutes` lets the user in, but every request fails with no redirect to login.
- `localStorage.clear("auth:cred")` wipes all of localStorage (`clear` ignores its argument).

---

## 5. Smaller frontend bugs

| Where | Bug |
|---|---|
| `src/components/posts/_create_post/PostCreateHeader.jsx` | Posting with no image or caption runs `Object.entries(null)`, which throws before the `try`. `formData` is also created on every render. |
| `src/components/posts/_create_post/LeftSide.jsx` | The X clears the preview but keeps the file in `newPost`. |
| `src/pages/PostCreatePage.jsx` | Uses `<Loading/>` without importing it, so it throws as soon as `loading` is true. |
| `src/reducers/PostReducer.js` | `DATA_CREATED` adds the new post at the end of a newest-first feed. `POST_DELETED` filters on `item.id` (the backend uses `_id`). `actions.post.POST_LIKE_DISLIKE` doesn't exist, so the action type is `undefined`. |
| `AddComment.jsx` / `PostDetailsAddComment.jsx` | The input has no `value`, so it never clears visually. `setText("")` runs on every keydown. Empty comments can be sent. |
| `src/components/profile/ProfileEditHeader.jsx` | Adds a new `change` listener on every click, so the second photo change uploads twice, the third three times. |
| `src/components/profile/ProfileInfo.jsx` | The post count is `user.name.length`. The website link shows the email address. |
| `src/components/profile/PhotoGrid.jsx`, `_post_details/MorePostsSection.jsx` | Static placeholder images; never fetch the user's posts. |
| `src/components/notificaion/Notification.jsx` | The thumbnail is *your* avatar, not the post image. Only the time (HH:MM) is shown, never the date. Poke notifications are dropped. |
| `src/components/posts/actions/ShareAction.jsx` | The copied link has no `http://` in front. |
| `src/components/auth/LoginForm.jsx` | Sends you to `/edit-profile` after login. |
| `src/components/auth/RegistrationForm.jsx` | Sends a `username` the backend ignores. Requires 8+ characters; the backend has no minimum (password change requires 6). |
| `src/components/auth/Logout.jsx` | Never calls `POST /auth/logout`. |
| `CommentDelete.jsx.jsx` / `PostDelete.jsx.jsx` | Imported as `.jsx`. This only works because Vite tries adding `.jsx` to the name. |

---

## 6. Backend issues (only if it can be changed)

- `dotenv` is installed but never loaded, so `.env` is ignored and the default JWT secrets and 2-minute expiry are
  always used. `helmet` and `express-rate-limit` are installed but unused.
- Deleting a post leaves its comments, notifications and image file behind. Notifications then link to a post that
  returns 404.
- `GET /posts` returns a bare array with no total or `hasMore`, so the frontend only finds the end by requesting an
  empty page.
- `getPostById` crashes (500) if the author has been deleted. `Poke.getUserPokes` calls `.sort` on a Promise. Every
  post triggers N+1 user lookups.
- `Token.storeRefreshToken` hardcodes a 20-minute expiry, ignoring `REFRESH_TOKEN_EXPIRES_IN`.
- Multer saves to `uploads/` relative to the current directory, so the server has to be started from `backend/`.
  On Windows, image paths are stored with backslashes; browsers fix this in URLs.
- Multer errors (e.g. file over 5 MB) fall through to a generic 500.

---

## 7. Where to go next

```
 [1] Get it loading         fix the logo-2 references (a few minutes)
 [2] Fix the state design   per-action loading + update posts in place,
                            no refetch-everything      --> fixes most of section 5
 [3] Fix auth               one interceptor, refresh only on 401 with
                            TOKEN_EXPIRED, one shared refresh, logout on failure,
                            call /auth/logout
 [4] Finish the features    profile grid, More posts, liked state, notification
                            thumbnail/read/poke, forgot password, edit post
```

**Ordering depends on the goal.** For an assignment with a feature checklist, do [4] right after [1]. For a
long-lived project, do [2] and [3] first, because [4] built on the current state design would inherit the same
problems.

### Open questions

- Is the backend fixed (provided), or can it be changed?
- Is this an assignment with a required feature list, or an open-ended project?
- OpenSpec has no root in this project yet (`openspec init` or a registered store is needed before capturing changes).
