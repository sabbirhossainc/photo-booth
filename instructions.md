# Deployment guide: put Photo Booth online for $0

Step-by-step instructions for publishing the app: the frontend on **Netlify**, the API on **Render**, data on
**MongoDB Atlas** and images on **Cloudinary**. Everything uses free tiers with no credit card.

The code side is finished; this guide covers the steps that need your accounts. They are the remaining tasks 7.2–8.3
of the OpenSpec change in `openspec/changes/deploy-free-tier-stack/`.

```
 GitHub (main) --push--> Netlify (apps/web)  -->  https://<site>.netlify.app
              \-------> Render  (apps/api)  -->  https://<service>.onrender.com/api
                                                      |              |
 cron-job.org -- GET /api/health every 10 min --------+              |
                                                      v              v
                                               MongoDB Atlas     Cloudinary
```

---

## Before you start

Already done:

- [x] MongoDB Atlas free cluster and database user (the connection string is in `apps/api/.env`)
- [x] Cloudinary account, using the root API key (in `apps/api/.env`)
- [x] The code is on `main` locally and the demo data seeds correctly

Have ready:

- [x] A GitHub account with access to `github.com/sabbirhossainc/photo-booth`
- [x] A way to generate random secrets, either of:
  - `openssl rand -hex 32` (Git Bash)
  - `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Choose your two names now**, because each service needs the other's address:

| | Example | Your choice |
|---|---|---|
| Render service name | `photobooth-api` → `https://photobooth-api.onrender.com` | ok|
| Netlify site name | `photobooth-hub` → `https://photobooth-hub.netlify.app` | ok|

If a name is taken, the service picks a different address. That's fine; just use the real addresses in the later
steps.

---

## Step 1: Push the code to GitHub (task 7.2)

```bash
git push origin main
```

Render and Netlify both deploy from the `main` branch on GitHub. Every later push to `main` redeploys both
automatically.

---

## Step 2: Check MongoDB Atlas network access

1. Open Atlas, then **Network Access**.
2. Make sure `0.0.0.0/0` (allow access from anywhere) is listed. Render's free tier has no fixed IP address, so this
   is required.
3. Keep the database user's password long and random. It's what protects the database now.

---

## Step 3: Create the API on Render (task 7.2)

1. Sign up at **render.com** with GitHub. No card is needed.
2. Click **New → Web Service** and connect the `photo-booth` repository.
3. Fill in:

   | Field | Value |
   |---|---|
   | Name | your Render service name |
   | Branch | `main` |
   | Root Directory | *(leave empty: the repo root)* |
   | Runtime | Node |
   | Build Command | `npm ci -w apps/api` |
   | Start Command | `npm start -w apps/api` |
   | Instance Type | **Free** |

4. Under **Environment Variables**, add the following. Use **new** random secrets for production; don't reuse the
   ones in your local `.env`.

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `NODE_VERSION` | `22` |
   | `JWT_SECRET` | a new random hex string |
   | `REFRESH_TOKEN_SECRET` | a different new random hex string |
   | `JWT_EXPIRES_IN` | `15m` |
   | `REFRESH_TOKEN_EXPIRES_IN` | `7d` |
   | `MONGODB_URI` | your Atlas connection string (same as in `apps/api/.env`) |
   | `MONGODB_DB` | `photobooth` |
   | `CLOUDINARY_CLOUD_NAME` | from `apps/api/.env` |
   | `CLOUDINARY_API_KEY` | from `apps/api/.env` |
   | `CLOUDINARY_API_SECRET` | from `apps/api/.env` |
   | `CORS_ORIGINS` | `https://<your-netlify-site>.netlify.app` (no trailing slash) |

   `PORT` is set by Render automatically. Don't add it.

5. Under **Advanced → Health Check Path**, enter `/api/health`.
6. Under **Advanced → Build Filters**, limit auto-deploys to changes that affect the API. The service builds from the
   repo root, so without filters **every** push redeploys it, including frontend-only or docs-only changes. Each
   redeploy costs build minutes and restarts the free instance, so the next visitor gets a cold start.

   | Filter | Paths (one per line) |
   |---|---|
   | Included Paths | `apps/api/**`<br>`package.json`<br>`package-lock.json` |
   | Ignored Paths | `**/*.md` |

   The root `package.json` and `package-lock.json` are included because API dependencies are installed from the root
   lockfile. Manual deploys (**Manual Deploy → Deploy latest commit**) always work, whatever the filters say.

7. Click **Create Web Service** and wait for the deploy to finish (a few minutes).
8. **Check it:** open `https://<your-service>.onrender.com/api/health`. You should see `{"status":"ok"}`.

If the deploy log says `Missing required environment variable(s): ...`, add the variable it names. The service
redeploys on its own.

---

## Step 4: Seed the production demo data (task 7.3)

Render's free tier has no shell, so run the seed **from your computer** against the production database. In Git Bash,
from the repo root:

```bash
NODE_ENV=production \
MONGODB_DB=photobooth \
CORS_ORIGINS=https://<your-netlify-site>.netlify.app \
DEMO_EMAIL=demo@photobooth.dev \
DEMO_PASSWORD=<choose-a-demo-password> \
npm run seed
```

- This writes to the `photobooth` database and the Cloudinary folder `photobooth/prod/seed`. Your development data
  (`photobooth_dev`, `photobooth/dev`) isn't touched.
- The connection string and Cloudinary keys still come from `apps/api/.env`, which uses the same cluster and account.
- **Check it:** open `https://<your-service>.onrender.com/api/posts`. You should see 7 posts whose `image` values
  start with `https://res.cloudinary.com/`.

---

## Step 5: Create the website on Netlify (task 7.4)

1. Sign up at **netlify.com** with GitHub. No card is needed.
2. Click **Add new site → Import an existing project → GitHub** and choose `photo-booth`.
3. Netlify reads `netlify.toml` from the repo, so leave the build settings as detected:
   - Base directory: *(empty)*
   - Build command: `npm run build -w apps/web`
   - Publish directory: `apps/web/dist`
4. Under **Site configuration → Environment variables**, add:

   | Key | Value |
   |---|---|
   | `VITE_SERVER_BASE_URL` | `https://<your-service>.onrender.com/api` |

5. Under **Site configuration → Site details → Change site name**, set your chosen Netlify name.
6. Click **Deploys → Trigger deploy**. `VITE_SERVER_BASE_URL` is read at build time, so changing it later also needs a
   new deploy.
7. If the final Netlify address differs from the one you put in Render's `CORS_ORIGINS`, update `CORS_ORIGINS` on
   Render. Render redeploys by itself.
8. **Check it:**
   - The site loads.
   - Refreshing a deep link such as `/post-details/5eed00000000000000000b02` doesn't give a 404.
   - The browser console shows no CORS errors.

---

## Step 6: Keep the API awake with a free scheduled ping (task 7.5)

Render's free service sleeps after 15 minutes without traffic. The first visitor after that waits about a minute and
sees the "Waking up the server…" screen.

> **Note:** A Render staff member has asked free-tier users not to keep services awake artificially. It's informal
> forum guidance, not a written rule, and many people ping anyway. Read Render's current terms and decide. If you
> skip this step, the app still works: visitors just see the wake-up screen after quiet periods.

1. Sign up at **cron-job.org**. It's free.
2. Click **Create cronjob**:

   | Field | Value |
   |---|---|
   | Title | Photo Booth keep-alive |
   | URL | `https://<your-service>.onrender.com/api/health` |
   | Schedule | Every **10 minutes** |
   | Notifications | On failure (optional, but useful) |

3. Save. One service pinged around the clock uses about 744 of Render's 750 free hours a month.
4. **Check it:**
   - The job's history shows `200` responses.
   - After 24 hours, Render's **Events** tab shows no spin-downs.

---

## Step 7: Test the live site (tasks 8.1–8.3)

Use a private or incognito window.

- [ ] **8.1 Smoke test:**
  1. Press **Try the demo**. You should land on the feed with sample posts.
  2. Scroll the feed, like a post and add a comment.
  3. **Create** a post with an image. It appears in the feed.
  4. **Edit profile:** change the photo. The sidebar avatar updates.
  5. Open your new post and **delete** it.
  6. Open **Notifications**, then **log out**. You should land on the login page.
  7. Check Render's **Logs** for `5xx` errors.
- [ ] **8.2 Real account:**
  1. Sign up as a new user, log in, and create a post.
  2. Log in as the demo user and confirm you can see that post.
  3. Re-run the Step 4 seed command and confirm the real user's post is still there.
- [ ] **8.3 Idle test:**
  1. Leave the site alone for at least 30 minutes, then reopen it. With the ping running, it loads without the wake-up
     screen.
  2. Note each dashboard's usage as a baseline in the root `README.md`: Netlify credits, Render hours and bandwidth,
     Cloudinary credits and Atlas storage.

When you've finished, tick tasks 7.2–8.3 in `openspec/changes/deploy-free-tier-stack/tasks.md`, then archive the
change with `/openspec-archive-change deploy-free-tier-stack`.

---

## Step 8: Turn on password-reset emails (SMTP)

The "Forgot password?" feature emails a one-hour, single-use link. The API sends it over SMTP, so it needs an email
account. This guide uses **Brevo** (free: about 300 emails a day, no card, and no domain of your own needed). Any other
SMTP service works the same way. Until you finish this step the API answers reset requests with "email temporarily
unavailable" and the app shows that message; nothing else breaks.

> Dashboard labels change from time to time. If a menu name below differs, look for the nearest match.

1. Sign up at **brevo.com** and finish the account setup.
2. **Verify a sender address.** Open **Senders, Domains & Dedicated IPs → Senders → Add a sender**, enter a name
   (for example `Photo Booth`) and an email address you own, then click the confirmation link Brevo emails to it.
   - Brevo will only send from verified senders. Mail from a free address like Gmail often lands in spam, but it works
     for a portfolio project. A custom domain with SPF/DKIM is better if you ever add one.
3. **Get the SMTP credentials.** Open your account menu → **SMTP & API → SMTP** tab. Note:
   - **SMTP server**: `smtp-relay.brevo.com`
   - **Port**: `587`
   - **Login**: shown on that page (it looks like `xxxxxx@smtp-brevo.com`; it is **not** your account email)
   - **Password**: click **Generate a new SMTP key**, name it `photobooth`, and copy the key now (it is shown once).
4. On Render, open your API service → **Environment** and add:

   | Key | Value |
   |---|---|
   | `SMTP_HOST` | `smtp-relay.brevo.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | the SMTP **Login** from step 3 |
   | `SMTP_PASS` | the SMTP key from step 3 |
   | `MAIL_FROM` | `Photo Booth <your-verified-sender@example.com>` (the address verified in step 2) |
   | `WEB_APP_URL` | `https://photobooth-hub.netlify.app` (your Netlify address, no trailing slash) |

   Save. Render redeploys by itself.
5. **Check it** (use a throwaway account, not the demo account; the demo account never receives reset emails):
   1. Sign up with an email address you can read.
   2. Log out, press **Forgot password?** on the login page and submit that email.
   3. The screen says "If that email is registered, a reset link is on its way". The email arrives within a minute
      (check spam the first time). Its button opens `…/reset-password#token=…`.
   4. Choose a new password. You land on the login page with a "Password updated" message, and the new password works.
   5. Open the same link again: it says the link is no longer valid.
6. **Testing locally:** put the same `SMTP_*`, `MAIL_FROM` settings in `apps/api/.env` and set
   `WEB_APP_URL=http://localhost:5173`. If you leave `SMTP_*` empty (and `NODE_ENV` is not `production`), the API
   prints the reset link in its console instead of sending an email, which is enough to test the flow.

Keep the SMTP key secret like the other secrets. If it leaks, delete it in Brevo (SMTP & API → SMTP keys), generate a new
one and update `SMTP_PASS` on Render.

---

## Ongoing upkeep

| When | What |
|---|---|
| Visitors made a mess of the demo account | Re-run the Step 4 seed command. It restores the demo profile and deletes posts made as the demo user |
| Monthly | Check the free-tier usage pages: Netlify (300 credits, hard cap), Render, Cloudinary (about 25 credits) and Atlas |
| A secret may have leaked | Generate a new one, update it on Render (and in `apps/api/.env` if it's Atlas or Cloudinary), then redeploy |
| You changed the API address | Update `VITE_SERVER_BASE_URL` on Netlify and redeploy |
| You changed the site address | Update `CORS_ORIGINS` and `WEB_APP_URL` on Render |
| The SMTP key leaked or expired | Generate a new key in Brevo and update `SMTP_PASS` on Render (Step 8) |

## If something goes wrong

| Symptom | Likely cause and fix |
|---|---|
| Render deploy exits with `Missing required environment variable(s)` | Add the variable named in the log (Step 3) |
| Health check returns `503` | Atlas is unreachable: check Network Access (Step 2) and `MONGODB_URI` |
| Site loads but every request fails with a CORS error | `CORS_ORIGINS` on Render doesn't exactly match the Netlify address (scheme, no trailing slash) |
| Image uploads fail with a 403 | The Cloudinary key isn't allowed to upload. Use the root key under Settings → API Keys |
| "The demo account is not set up yet" | Run the Step 4 seed against `photobooth` |
| Refreshing a page gives a Netlify 404 | `netlify.toml` wasn't picked up: check the base directory is empty |
| Wake-up screen every time | The API is asleep. Check the cron-job.org job (Step 6) |
| Forgot password says "email temporarily unavailable" | `SMTP_*` / `MAIL_FROM` aren't set on Render, or Brevo rejected the sender. Check the Render logs and that the sender is verified (Step 8) |
| Reset email never arrives | Check spam, that `MAIL_FROM` is the verified sender, and Brevo's **Transactional → Logs** page |
