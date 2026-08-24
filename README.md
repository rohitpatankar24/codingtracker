# Squad — coding practice groups

A MERN-stack platform where people form groups to practice coding problems
together: Google sign-in, admin-approved groups, real-time chat with problem
pinning and solution sharing, cross-platform progress tracking (Codeforces /
LeetCode / GeeksforGeeks), a difficulty-weighted leaderboard, upcoming-contest
reminders, a browser extension for one-click pinning, and a live head-to-head
**Challenge** mode judged by both speed and code complexity.

> Want to put this online? See **[DEPLOYMENT.md](./DEPLOYMENT.md)** —
> frontend on Vercel, backend on Render (Vercel alone can't run this
> backend; see that file for why).

## Stack

- **Frontend**: React (Vite), plain CSS, `react-router-dom`, `socket.io-client`, `highlight.js`
- **Backend**: Node.js, Express, Socket.io, Passport (Google OAuth 2.0), JWT, `node-cron`
- **Database**: MongoDB via Mongoose
- **AI**: Google Gemini API (time-complexity judging for Challenges)
- **Extension**: Chrome Manifest V3

## Setup

### 1. MongoDB
Local `mongod` or free MongoDB Atlas.

### 2. Google OAuth
console.cloud.google.com/apis/credentials → Web application → redirect URI
`http://localhost:5000/api/auth/google/callback`.

### 3. Gemini API key (for the Challenge feature)
Get a free key at aistudio.google.com/apikey.

### 4. Backend
```bash
cd backend
cp .env.example .env
# fill in MONGODB_URI, GOOGLE_CLIENT_ID/SECRET, JWT_SECRET, GEMINI_API_KEY
npm install
npm run dev
```

### 5. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## The Challenge feature

Post a problem to the group as a challenge; everyone races to solve it,
ranked by **time complexity first, speed second** — a fast-but-brute-force
solution loses to a slower-but-optimal one.

**How timing works.** Clicking "Start challenge" opens the problem in a new
tab and records a personal start timestamp server-side. A background poller
(challengeScheduler.js, every 20s) checks the connected handle's own
submission history:
- **Codeforces** — official user.status API. Reliable.
- **LeetCode** — unofficial recentAcSubmissionList GraphQL query (confirmed
  via testing against its real, current shape). Works today; the endpoint
  only ever returns the last ~20 accepted submissions, so a very active
  solver could in principle push a match off the list before the next poll.
- **GeeksforGeeks** — no submission-history API exists at all, so GfG
  challenges use a manual "I solved it" button instead. These are visibly
  flagged platformVerified: false throughout the UI so they're never
  presented with the same confidence as an auto-detected solve.

The moment a solve is detected (or manually confirmed), the timer stops and
locks in — no further action needed for the time part.

**How complexity works.** Neither Codeforces nor LeetCode's public APIs
expose a person's submitted source code to anyone but the submitter
themselves — this was verified, not assumed, before building anything. So
code capture needs one small step: once a solve is detected, the person
pastes their code into the app, which sends it to the Gemini API constrained
(via JSON-mode output) to a fixed ladder — O(1) < O(log n) < O(sqrt n) <
O(n) < O(n log n) < O(n^2) < O(n^3) < O(2^n) < O(n!) — so any two
submissions are always comparable. This is an LLM's best estimate, not a
formal proof, and is surfaced as such (with Gemini's one-line justification
shown alongside the verdict).

**Ranking.** Sort by complexity rank, then by time taken as the tiebreaker.
Verified with a concrete scenario: a submitter who solved fastest but with
an O(n^2) solution is correctly out-ranked by a slower O(n log n) solution —
this is the whole point of the feature, and it's unit-tested, not just
assumed to work.

**What's built vs. not:** the timer detection, Gemini judging, ranking, and
manual GfG fallback are all implemented and unit-tested. Not built: an
extension enhancement to auto-grab code straight off a submission page
(would remove the one manual paste step) — currently the extension only
handles pinning, not challenge code capture.

## Other features (carried over from earlier phases)

- **Auth**: Google OAuth 2.0, JWT sessions, separate longer-lived extension tokens.
- **Groups**: create/join via 7-character code, admin-approval workflow,
  leave-group with automatic admin handoff (or group deletion if the last
  member leaves).
- **Chat**: Socket.io rooms per group, text/pin/solution/challenge message
  types, syntax-highlighted shared code (highlight.js, curated language
  set, output verified HTML-safe against injected script tags), live
  unread badges (socket auto-joins every group you're in, not just the one
  you have open).
- **Progress sync**: Codeforces (official API), LeetCode (unofficial
  GraphQL), GfG (community-run stats proxy — GfG's own profile page moved
  to a client-rendered Next.js app that no longer exposes stats as
  scrapeable HTML, so this calls gfg-stats.tashif.codes instead, a
  third-party project built for exactly this) — all verified against their
  real current shapes, unit-tested with mocked responses, and auto-resynced
  every 6 hours via node-cron with rate-limit-aware pacing. GfG remains the
  most fragile of the three: it now depends on both GfG's own site *and* a
  volunteer-run proxy staying stable.
- **Leaderboard**: difficulty-weighted (Easy x1, Medium x3, Hard x5), not
  raw solved count — verified to correctly rank "fewer solves but harder
  problems" above "more solves but all easy."
- **Contests**: upcoming Codeforces + LeetCode contests, live countdown,
  cached 10 minutes, resilient to either platform's fetch failing.
- **Browser extension**: Manifest V3, reads whatever problem page you're on
  and pins it to a chosen group in one click.

## Testing note

Every piece of non-trivial logic in this project (platform sync parsing,
leaderboard scoring/tie-breaks, contest merging, unread-count math,
challenge detection/ranking/scheduling, Gemini's success/failure/malformed-
response paths) was unit-tested against mocked data matching each external
API's real, current, verified shape — not just written and assumed correct.
The full backend also boots cleanly (verified) short of an actual reachable
MongoDB instance, which this build environment doesn't have.
