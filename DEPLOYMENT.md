# Deploying Squad

Short version: **frontend → Vercel, backend → Render (or Railway)**, database
stays on MongoDB Atlas. This isn't a style preference — it's a hard
requirement. Vercel runs backend code as short-lived serverless functions,
and this backend has two things that need a real, continuously-running
process instead:

- **Socket.io** — real-time chat and challenges need long-lived WebSocket
  connections, which serverless functions can't hold open.
- **Two background jobs** — the 6-hour platform-stats resync (`node-cron`)
  and the 20-second challenge-solve poller (`setInterval`) both rely on the
  Node process staying alive continuously between requests. On serverless,
  the process can be frozen or killed between invocations, silently
  breaking both.

Render and Railway both run your `server.js` as an ordinary, persistent
Node server (like running it on your own machine, just hosted) — so
Socket.io and both schedulers work with **zero code changes** once deployed
there. This guide uses Render; Railway's flow is nearly identical.

## 1. Push your code to GitHub

Both Vercel and Render deploy from a Git repository. If you haven't already:

```bash
cd coding-tracker
git init
git add .
git commit -m "Initial commit"
```

Create a new repo on GitHub, then push:

```bash
git remote add origin https://github.com/<you>/<repo-name>.git
git branch -M main
git push -u origin main
```

## 2. Deploy the backend to Render

1. Go to render.com, sign up/log in with GitHub.
2. New -> Web Service -> connect your repo.
3. Settings:
   - Root Directory: `backend`
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: Free is fine to start (note: Render's free tier
     spins down after inactivity and takes ~30-60s to wake back up on the
     next request -- fine for a personal project, worth knowing about).
4. Add these Environment Variables in Render's dashboard (never commit
   real secrets to Git):

   - MONGODB_URI -- your Atlas connection string
   - JWT_SECRET -- a long random string
   - JWT_EXPIRES_IN -- 7d
   - GOOGLE_CLIENT_ID -- from Google Cloud Console
   - GOOGLE_CLIENT_SECRET -- from Google Cloud Console
   - GOOGLE_CALLBACK_URL -- https://<your-render-service>.onrender.com/api/auth/google/callback
   - FRONTEND_URL -- your Vercel URL (set this after step 3 -- Render lets
     you edit env vars any time and redeploy)
   - GEMINI_API_KEY -- your Gemini key
   - NODE_ENV -- production

5. Click Create Web Service. Render will build and deploy; you'll get a
   URL like https://squad-backend-xyz.onrender.com. Copy this -- you need
   it for the next steps.

## 3. Deploy the frontend to Vercel

1. Go to vercel.com, sign up/log in with GitHub.
2. Add New -> Project -> import your repo.
3. Settings:
   - Root Directory: `frontend`
   - Framework Preset: Vite (Vercel usually auto-detects this)
   - Build Command: `npm run build` (default)
   - Output Directory: `dist` (default)
4. Add an Environment Variable:
   - VITE_API_URL -- your Render backend URL from step 2, e.g.
     https://squad-backend-xyz.onrender.com (no trailing slash)
5. Click Deploy. You'll get a URL like https://squad-yourname.vercel.app.

## 4. Wire the two together

Now that you have both URLs, go back and update:

On Render (backend env vars) -> set FRONTEND_URL to your actual Vercel URL,
e.g. https://squad-yourname.vercel.app -> save -> Render redeploys
automatically.

In Google Cloud Console (console.cloud.google.com/apis/credentials): add a
second Authorized redirect URI alongside your localhost one:
```
https://squad-backend-xyz.onrender.com/api/auth/google/callback
```
(Keep the localhost one too -- you can have both, so local dev keeps
working.)

## 5. Update the browser extension for production

Open `extension/manifest.json` and add your Render URL to
`host_permissions`, alongside the existing `localhost:5000` entry:

```json
"host_permissions": [
  "http://localhost:5000/*",
  "https://squad-backend-xyz.onrender.com/*",
  "https://leetcode.com/*",
  "https://*.leetcode.com/*",
  "https://codeforces.com/*",
  "https://*.codeforces.com/*",
  "https://practice.geeksforgeeks.org/*",
  "https://www.geeksforgeeks.org/*"
]
```

Then in the extension popup's "Site address" field, people connecting to
your deployed version should enter the Render URL instead of
http://localhost:5000. If you want to publish the extension itself (Chrome
Web Store), that's a separate process outside this guide's scope.

## 6. MongoDB Atlas network access

If you haven't already, make sure Atlas allows connections from Render's
IPs. Simplest for a personal project: Network Access -> Add IP Address ->
Allow Access from Anywhere (0.0.0.0/0). Fine for a hobby deployment; for
anything more sensitive, Render also publishes specific outbound IP ranges
you can allowlist instead.

## What you do NOT need to change

- server.js / Socket.io / node-cron / the challenge poller -- all work
  identically on Render to how they work locally, since it's the same kind
  of persistent process either way.
- CORS logic in app.js -- already reads FRONTEND_URL from the environment,
  so setting that correctly on Render is enough; no code edit.
- The Google OAuth redirect logic -- already builds the redirect from
  FRONTEND_URL, so again, just an env var, not a code change.
- PORT handling in server.js -- already reads process.env.PORT, which
  Render sets automatically.

## What DID need to change (already done in this codebase)

- frontend/src/api/axios.js and frontend/src/api/socket.js now read
  VITE_API_URL at build time. Locally, this is unset, so both fall back to
  relative paths that Vite's dev-server proxy handles -- meaning your local
  dev workflow (npm run dev) is completely unaffected by any of this. In
  production, Vercel bakes the Render URL in at build time, since the
  frontend and backend now live on two different domains with no proxy
  between them.

## Sanity-checking the deployment

1. Visit your Vercel URL, click Continue with Google -- you should land
   back on /auth/success and then the dashboard.
2. Open the browser console (F12) -> Network tab -> confirm API calls are
   going to your Render URL, not localhost or the Vercel domain itself.
3. Create a group, open its chat in two browser windows (or one normal +
   one incognito, signed in as a different account) -- messages should
   arrive in both live, confirming Socket.io is working across the Render
   deployment.
4. Check Render's logs (dashboard -> your service -> Logs) a few minutes
   after startup -- you should see "[scheduled-sync] registered..." and
   "[challenge-poll] started..." lines, confirming both background jobs are
   alive on the persistent server.
