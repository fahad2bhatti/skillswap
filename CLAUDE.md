# SkillSwap — Splitwise for skills

> Teach what you know, learn what you need. Every swap is tracked.

Built by team **404Dev** (Muhammad, Muhib) for **Banao Express** (Thu 17 Dec 2026, 10 PM → Sun 20 Dec 2026, 10 PM, Pakistan time).
**Talk to the user in Roman Urdu.** For project changes, give a script he can paste into his Ubuntu terminal that creates or updates every file needed.

---

## Competition rules (do not break these)

- Everything is built after **Thu 17 Dec, 10 PM PKT**. Never paste in code written before kickoff.
- Code lives in this **new public repo**; judges read the commit history. Commit small and often.
- The app must **open from a link in a browser**. Deploy early (Saturday at the latest), not on Sunday night.
- It's behind a login, so the submission notes must contain a demo account. We also have a **Try Demo** button.
- "Any app that does one job." Our one job: **find someone to swap skills with, agree a plan, and keep the swap honest.**
- Submit by Sunday ~6–7 PM, then use "Update submission". The dashboard locks at 10 PM sharp.
- Daily vlog clip on the dashboard (YouTube dates prove the 72 hours).

### Judging
Execution 30 · Problem & market 20 · Originality 20 · Design 20 · Potential 10.
Execution is the biggest: **fewer features, zero bugs.** Target category: "In the larger national interest".

---

## Scope

**Build:** onboarding (+ GitHub import), matches with % and reasons, swap requests, AI swap contract (Groq), signing, sessions (teacher logs, learner confirms), Skill Ledger, Trust Score, reviews, public certificate, Try Demo.

**Don't build:** chat, shared workspace, notifications, file upload. A Jitsi link covers sessions.

---

## Stack

| Part | Tech |
|---|---|
| Frontend (`client/`) | React + TypeScript + Vite, Redux Toolkit + RTK Query, React Router, Tailwind + shadcn/ui, Motion, Lucide icons, Sonner toasts, React Hook Form + Zod |
| Backend (`server/`) | Node + Express + TypeScript, TypeORM, PostgreSQL, Zod, JWT, bcryptjs, helmet, express-rate-limit |
| AI | Groq (OpenAI-compatible API), key only on the server |
| Deploy | Vercel (client), Render (server), Neon (Postgres) |

---

## Backend (`server/`) — done and tested

```
server/src/
  index.ts            entry: exports the app (Vercel) or listens on PORT (laptop/Render)
  createApp.ts        Express app, CORS, rate limits, routes, ready() DB gate
  config.ts           env vars
  data-source.ts      TypeORM + repositories (db.users(), db.swaps(), …)
  seed.ts             wipes DB, seeds 42 skills, 30 Pakistani users (6 demo partners), past swaps + reviews
  entities/           User, Skill, UserSkill, Swap, Session, Review
  routes/             auth, profile, swaps, dashboard
  services/
    matching.ts       match score + reasons
    swaps.ts          swap state machine, sessions, demo-partner automation
    plan.ts           Groq swap plan with template fallback
    ledger.ts         who owes whom
    stats.ts          trust score, reputation
    demo.ts           Try Demo guest + catalog
    github.ts         skills from public GitHub repos
    catalog.ts        skill list, GitHub language → skill map
```

Entity columns all have explicit `type:` because `tsx` doesn't emit decorator metadata. Keep it that way.

### Swap state machine
`pending → accepted (plan made) → active (both signed) → completed (both taught every session)`; also `declined`, `cancelled`.
Only `pending`/`accepted` can be cancelled. An active swap can't be cancelled: that's the skill debt.

### API (all under `/api`, JSON, `Authorization: Bearer <token>`)

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | `{ ok, ai }` |
| POST | `/auth/register` | `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` |
| POST | `/auth/demo` | fresh guest account → `{ token, user }` |
| GET | `/auth/me` | user + skills + stats |
| GET | `/skills` | catalog (public) |
| PUT | `/profile` | `{ name?, bio?, university?, city?, githubUsername? }` |
| PUT | `/profile/skills` | `{ teach: [{skillId, level}], learn: [{skillId, level}] }` replaces both lists |
| POST | `/profile/github-import` | `{ username }` → `{ repos, suggestions: [{skillId, name, repos, level}] }` (not saved) |
| GET | `/users/:id` | public profile, stats, reviews, certificates |
| GET | `/matches` | `[{ user, score, mutual, theyTeach, iTeach, suggested, reasons, breakdown, trustScore, existingSwapId }]` |
| GET | `/swaps` | my swaps with `progress` |
| POST | `/swaps` | `{ receiverId, iTeachSkillId, theyTeachSkillId, message?, sessionsEach? }` |
| GET | `/swaps/:id` | detail: plan, sessions (`iTaught`, `canConfirm`), progress, `meetUrl`, `myReview` |
| POST | `/swaps/:id/accept` · `/decline` · `/cancel` · `/sign` · `/regenerate-plan` | |
| POST | `/swaps/:id/sessions` | `{ topic?, notes?, scheduledAt? }` teacher logs a session |
| POST | `/sessions/:id/confirm` | learner confirms |
| POST | `/swaps/:id/review` | `{ rating 1–5, comment? }` completed swaps only |
| GET | `/ledger` | `{ entries:[{partnerId, partnerName, given, received, balance}], youOwe, owedToYou, … }` |
| GET | `/dashboard` | stats, ledger, active swaps, incoming request count, sessions to confirm |
| GET | `/certificates/:swapId` | public, no login (shareable) |

Errors are always `{ error: "Readable sentence." }` with a proper status code.

### Algorithms
- **Match score** = 45% mutual coverage + 20% level fit + 15% trust + 10% same university (6% same city) + 10% recently active. One-way matches are labelled and ranked below mutual ones. Every part produces a "why matched" reason.
- **Trust Score** = `(completed + 2) / (started + 4)` → new users start at 50%, one swap can't game it.
- **Reputation** = 50 per completed swap + 5 per review star.
- **Ledger**: each confirmed session moves one session from learner to teacher. `balance < 0` = you owe.
- Demo guests never affect real people's stats, reviews or certificates.

### Loopholes closed
Self-request · duplicate open swap with the same person · requesting a skill the other person doesn't teach · only the receiver accepts/declines · only participants see a swap (others get 404) · only the learner confirms a session · one unconfirmed session per teacher at a time · no more sessions than promised · review only after completion, once · skill can't be in both lists · zod on every input · rate limits on auth, demo, GitHub import and AI plans · Groq output validated, template fallback.

### Demo
- `POST /auth/demo` makes a new guest each time (deleted after 24 h): one active swap with **Sara** (you owe 1 session, one session to confirm), an incoming request from **Hamza**, a completed swap + certificate + review with **Ayesha**.
- Demo partners (`isBot`) accept, sign, log and confirm on their own after ~2.5 s.
- Seeded accounts all use password `skillswap123` (e.g. `sara.ahmed@skillswap.pk`).

---

## Design rules (unslop)

Visual reference: `~/skillswap-design-ref/skillswap-design/` (390px mobile frames). Reference only, never copied into the repo. Tokens live in `client/src/index.css`.

- Font **Inter** 400/500/600/700. Text `#172033`, muted `#4A576B`. Body 14–15px, line-height 1.45; h1 24px/700, h2 16px/700. Contrast ≥ 4.5:1. Input border `#CBD3DF`.
- Primary `#0E7490` (buttons, active, rings); primary dark `#0B5F75` (active tab text). Secondary button: white, border `#CBD3DF`. Danger button: white, text `#B42318`, border `#F0C5C0`.
- Background `#F4F7FA`, white cards, **1px borders `#E3E8EF` instead of shadows**, card radius **12px**, buttons/inputs radius 10px, min height 48px. No card inside a card.
- Chips (pill, 12px, semibold): teach `#E3F3F7`/`#0B5F75` · learn `#EEE9FB`/`#5333B8` · neutral `#EBEFF5`/`#33405A` · warning `#FDF0DC`/`#8A4B06` · success `#DDF3EA`/`#0B6B4D`.
- Ledger: green `#0B6B4D` (owed to you), red `#B42318` (you owe). Error box `#FDECEA`/`#912018`.
- Spacing: 16px page padding, 12px gap between cards, 14px card padding. Top bar 56px, bottom tab bar 68px.
- No purple gradients, gradient text, glows, emoji icons, AI images, invented stats, or "Oops! Something went wrong".
- Icons: **Lucide** only. Avatars: the design's flat illustrated people (`components/Avatar.tsx`, colors hashed from the name), no photos. Logo: the design logo, `public/skillswap-logo.png` (full) and `public/skillswap-mark.png` (icon), via `components/Logo.tsx`.
- Desktop shell follows the design: text-only sidebar (Dashboard, Discover, My Skills, Swap Requests, My Exchanges, Profile, Settings) with Profile strength at the bottom; top bar with search (→ `/discover?q=`), "N new" badge and my avatar. Phones: logo top bar + bottom tabs. Cards use `components/Card.tsx`.
- Responsive, mobile-first: sidebar from 1024px (`lg`), bottom tab bar below it (no hamburger). Test 375 / 768 / 1280.
- Visible focus rings, real `<button>`s, labels on inputs, `alt` on images, never `transition-all`.

### Motion (only these, 150–300 ms, respect `prefers-reduced-motion`)
1. Match % ring fills 0 → score · 2. Match cards stagger in · 3. Request status change · 4. Contract sign checkmark draw · 5. Ledger number counts · 6. Session confirm tick + progress bar fill · 7. Certificate reveal · 8. Skeleton shimmer while loading.
Spring "pop" on accept; Sonner toasts; FAB "New swap" on mobile. No infinite loops.

### Screens
Landing (tagline, Try Demo, Match → Sign → Learn) · Onboarding (GitHub import → teach → learn) · Matches · Requests · Swap contract/detail · Dashboard (Skill Ledger first) · Profile (+ certificates) · Public certificate page.

### Tools
- `npx unslop-anything detect client/src` every night; fix what it flags.
- Sunday morning: run the unslop skill over the whole client.

---

## Frontend (`client/`) — done and tested

```
client/src/
  main.tsx            Redux Provider, MotionConfig reducedMotion="user", Sonner toaster
  App.tsx             all routes (public, RedirectIfAuthed, RequireAuth → onboarding / AppShell)
  index.css           design tokens (Tailwind v4 @theme + :root), skeleton shimmer, reduced motion
  api/                RTK Query: baseApi (401 → logout, errorMessage), auth, profile, dashboard, swaps, types
  app/                store + typed hooks
  components/         shared UI: AppShell, Sidebar, BottomNav, PageHeader, SkillPicker, SkillChip,
                      ConfirmDialog, MatchRing, ProgressBar, CountUp, AnimatedCheck, Empty/Error/Skeleton states
  components/ui/      shadcn button, input, label, skeleton (buttonVariants merges classes for Links)
  features/           per-screen parts: auth (slice, guards), onboarding, dashboard, discover, profile, swaps
  pages/              one file per route
  lib/                cn, format (dates, plurals), levels, motion presets
```

- **Routes**: public `/`, `/login`, `/signup`, `/certificate/:id`. Protected `/onboarding/basic|teach|learn`, `/home`, `/discover`, `/people/:id`, `/request/:userId`, `/swaps` (`?tab=incoming|outgoing|active|completed`), `/swaps/:id`, `/swaps/:id/review`, `/profile`, `/profile/skills`, `/settings`.
- **Auth**: JWT in Redux + `localStorage.ss_token`. Only the guards navigate after sign in/out: `RequireAuth` → `/login` without a token (or `logout(path)`'s target), → `/onboarding/basic` while the user has no skills; `RedirectIfAuthed` → `/home`.
- **Data**: RTK Query tags `Me`, `Matches`, `Swaps`, `Swap`, `Dashboard`, `Ledger`, `User`; mutations invalidate them. API `error` text is shown in a toast as-is; forms show it in a `FormError` box.
- **Demo bots**: the swap page polls every 3 s only while `waitingOnBot(swap)` (`features/swaps/waiting.ts`) is true, and stops when it waits on the user.
- **Every screen** has a skeleton, an empty state and an error state with "Try again". Decline/cancel/regenerate ask in `ConfirmDialog` first.
- **Browser checks** (puppeteer, outside the repo) covered auth, onboarding, dashboard, discover/request, the full swap lifecycle with a bot, review, certificate, profile, skills and settings, plus an a11y/responsive scan of every page at 375/768/1280 (names, labels, 44px targets, no horizontal scroll).

---

## Run locally

```bash
cd server
cp .env.example .env      # then set JWT_SECRET and GROQ_API_KEY
npm install
npm run seed              # wipes and fills the DB
npm run dev               # http://localhost:4000/api/health

cd ../client
cp .env.example .env      # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev               # http://localhost:5173
```
If the client shows a blank page after dependencies change: stop it, `rm -rf node_modules/.vite`, `npm run dev`.

## Deploy (Vercel for both, no card needed)
- **Neon**: create a project and copy the **pooled** connection string (host contains `-pooler`).
- **Seed Neon from the laptop** (also creates/updates tables): `cd server && DATABASE_URL='<neon url>' DB_SSL=true npm run seed`. Re-run it after any entity change, because production runs with `DB_SYNC=false`.
- **Backend on Vercel** (project root `server`, framework Express, detected automatically): Vercel picks `src/index.ts` because it imports `express`; that file `export =`s the app and only calls `listen()` when `VERCEL` is not set. `createApp.ts` holds the app; every `/api` request first awaits `ready()` (one DB connection per instance, pool max 5). Env: `DATABASE_URL`, `DB_SSL=true`, `DB_SYNC=false`, `JWT_SECRET` (`openssl rand -hex 32`), `CLIENT_ORIGIN` (exact frontend URL, no trailing slash), `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-120b`, `NODE_ENV=production`.
- **Frontend on Vercel** (project root `client`, framework Vite): env `VITE_API_URL=https://<backend>.vercel.app/api`. `client/vercel.json` rewrites every route to `index.html`.
- After the frontend URL is final, set it as `CLIENT_ORIGIN` on the backend project and redeploy the backend.
- **Demo partners don't use timers.** Nothing runs after a response on serverless, so `advanceBots(userId)` moves each bot swap one step when the user reads `/swaps`, `/swaps/:id` or `/dashboard` (the client polls every 3 s while waiting on a bot; bots wait 2 s after the last change).
- `render.yaml` still works for Render (free plan may ask for a card): build `npm install --include=dev && npm run build`, start `npm start`.
- **Groq**: `llama-3.3-70b-versatile` was shut down for free/developer tiers on 16 Aug 2026. Default model is `openai/gpt-oss-120b` (sent with `reasoning_effort: "low"`); a template plan is used if Groq fails.

## Timeline
- **Fri**: backend ✅ · all frontend screens ✅ · Groq key · first deploy.
- **Sat**: matches, swaps, contract, sessions, ledger wired · deploy.
- **Sun**: reviews, certificate, polish, unslop pass, README screenshots, 90-sec demo video · submit by 7 PM.
