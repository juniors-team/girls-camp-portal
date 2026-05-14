# Handoff to Claude Code — Girls Camp Portal

**From:** Cowork (Sarah's other Claude session)
**To:** Claude Code in VS Code
**Date:** May 14, 2026 ~01:10 AM
**Read first:** `CLAUDE.md`, `BRIEF.md`, `BUILD.md`, `TIMELINE.md`

---

## TL;DR

Phases 0-3 of the portal are built, committed, and pushed to `main`. Local dev runs fine. **Vercel production deploy is failing** — likely a webhook/cache issue, not a code issue. Need to (1) get the Vercel deploy green, (2) plan the DB swap to Turso (SQLite-compat hosted), (3) move to Phase 4: the reusable Prompt Builder pattern.

## ⚡ NEW (May 14, 2026) — plan changes Sarah landed

### Change 0 — Stage-based journey (most recent pivot, top priority)

The post-login dashboard is now a **6-stage journey map**, not a day-by-day list. Days still exist but the girl navigates by STAGE. Full spec in `content/STAGES.md` — read that file first; everything below this section pre-dates the stage pivot but is still accurate for everything else.

- 6 stages: 1·Ideation (D1) · 2·Brand Story (D2) · 3·Production (D3,4,5) · 4·Marketing (D6,7) · 5·Pitch (D8) · 6·Demo (D9)
- New route `/stage/[s]` (1-6). Single-day stages forward straight to that day; multi-day stages show a day picker.
- `/dashboard` is the stages journey map (replaces today's-mission + 10-day-progress UI)
- Stage status is derived from `DayProgress` — no schema change
- Stage colors map to section bg behind the box (pink-soft / yellow / sky / coral / mint / coral)
- Use `STAGE_BY_DAY`, `DAYS_BY_STAGE`, `STAGE_NAMES`, `STAGE_COLORS` constants from `content/STAGES.md` — port into `portal/src/lib/stages.ts`

### Change 1 — Login is by Girl ID, not slot code

- Girls now log in with their unique **Girl `displayId`** (auto-incrementing integer, e.g. `045`), not by typing `AMBER-01`.
- Schema change needed on `Girl` model: add `displayId Int @unique @default(autoincrement())`.
- Update `src/lib/auth-actions.ts` → `loginGirl` to look up `Girl` by `displayId` directly, not via `Slot.memberCode + active period`.
- Update `src/app/(auth)/login/page.tsx` — input now accepts a number (e.g. `045`), label "Your ID", placeholder "045". Input type still text (preserve leading zeros).
- The Slot relationship STAYS — used post-login to display her identity (`AMBER-01 · Layan`) and for admin grouping. Slots are still permanent. Periods are still permanent.
- Why this matters: archives Sarah's ID `001` when Period 1 ends; Hanan joins Period 2 with new ID `045`, inherits the AMBER-01 slot, sees only her own data. Sarah's data stays in DB forever, retrievable by her old ID.

### Change 2 — Visual direction pivoted

- The minimalist Anthropic-style mockup I built first was too quiet. Sarah pulled inspo from Rayo / Fika / Candles / Monsters Art Studio — chunky, saturated, layered color blocks, big serif with italic accents, offset shadows.
- New tokens in `content/DESIGN.md` (heavy update coming after this handoff).
- Standalone visual reference: `mockup-v2.html` at the project root — open in any browser.
- Key visual idioms: 2px charcoal borders, `box-shadow: 4px 4px 0 var(--charcoal)` offset shadow, Fraunces with italic for accent words, multi-color page sections (not all-white), chunky 100px-radius pill buttons.

---

## State of repository

**Repo:** https://github.com/sarahalk2001/girls-camp-portal (private)
**Branch:** `main`
**Latest commit:** `ea93f6d Prisma 7: move datasource.url to prisma.config.ts`

### Commits on main (newest first)

```
ea93f6d  Prisma 7: move datasource.url to prisma.config.ts
ee74279  Fix Vercel build: run prisma generate before next build
4812adf  Initial commit: Phases 0-3 + content + planning docs
```

### Stack

- Next.js 16.2.6 (App Router, no Turbopack)
- TypeScript · Tailwind v4
- Prisma 7.8.0 · SQLite (local) — needs swap to hosted DB for production
- jose 6 (JWT cookies) · bcryptjs · zod
- shadcn/ui not yet added (deferred to Phase 6 polish)

### What's built (Phases 0-3)

- ✓ Scaffold + deps in `portal/`
- ✓ Schema: `Squad → Slot (permanent member codes AMBER-01..SAND-08) → CampPeriod (isActive flag) → Girl (per slot per period)` + Brand + Artifact + DayProgress + PromptHistory + Admin
- ✓ Seed: 6 squads × 8 slots × 1 active period × 48 test girls + 1 admin
- ✓ Auth: `/login` (squad code only, no PIN — simplified), `/admin/login` (email+password), JWT cookies in `gcp-session`, `src/proxy.ts` for route protection (renamed from `middleware.ts` per Next 16)
- ✓ App shell: Rayda avatar block, Day 0-9 sidebar nav with progress badges, dashboard with today's mission + brand snapshot + 9-day progress bar, placeholder `/day/[n]` pages

### Key architectural decisions (already locked)

1. **Period/Slot model** (not the flat `Girl + Squad.period` from BRIEF). Login codes recycle across periods; old girls + work archive intact. See `portal/prisma/schema.prisma`.
2. **No PIN.** Girls log in with just the squad code (e.g. `AMBER-05`). Cards distribute codes physically. Admins still use password.
3. **Rayda** is the bot. Arabic for "female pioneer." Voice doc at `content/RAYDA_VOICE.md`. Minimal gradient avatar for now.
4. **Manual paste AI flow.** Portal NEVER calls AI APIs — builds prompts, girl pastes into Gemini/Pollinations/Higgsfield, uploads result.
5. **`portal/` subfolder** — Next.js app lives in `portal/`, not at repo root. Vercel root directory must be set to `portal`.

### File map

```
portal/
├── prisma/
│   ├── schema.prisma     # provider="sqlite", no url (Prisma 7)
│   └── seed.ts           # 6 squads × 8 slots × 1 period × 48 girls
├── prisma.config.ts      # datasource.url = process.env.DATABASE_URL (Prisma 7)
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx           # /login (squad code only)
│   │   ├── (auth)/admin/login/page.tsx     # /admin/login
│   │   ├── (app)/layout.tsx                # authenticated shell + Rayda + nav
│   │   ├── (app)/dashboard/page.tsx        # today's mission card
│   │   ├── (app)/day/[n]/page.tsx          # placeholder day flow
│   │   ├── admin/page.tsx                  # admin dashboard
│   │   ├── layout.tsx                      # root layout + Fraunces/Inter fonts
│   │   ├── page.tsx                        # / → redirect by session
│   │   └── globals.css                     # color tokens (placeholders)
│   ├── components/
│   │   ├── rayda-avatar.tsx                # gradient circle + greeting text
│   │   ├── day-nav.tsx                     # Days 0-9 sidebar
│   │   └── logout-button.tsx
│   ├── lib/
│   │   ├── prisma.ts                       # singleton
│   │   ├── session.ts                      # jose JWT helpers
│   │   ├── auth-actions.ts                 # loginGirl/loginAdmin/logout server actions
│   │   ├── json-helpers.ts                 # JSON↔string for SQLite arrays
│   │   └── types.ts                        # SQUAD_CONFIGS, ArtifactType, enums
│   └── proxy.ts                            # Next 16 middleware → proxy rename
└── package.json                            # build: "prisma generate && next build", postinstall: "prisma generate"
```

### Local dev confirmed working

```bash
cd portal
npm install
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
npm run dev      # → http://localhost:3000, login with AMBER-01 (no PIN)
```

---

## ❗ OPEN ISSUE: Vercel build failing

### Vercel setup

- Project: `girls-camp-portal` on Vercel
- Vercel Team: swaira's projects (Hobby plan)
- Root directory: `portal` ✓
- Application Preset: Next.js ✓ (was "Other" initially, fixed)
- Env vars set:
  - `SESSION_SECRET` (long hex from local .env)
  - `ADMIN_EMAIL` = sarah@coded.kw
  - `ADMIN_PASSWORD_DEFAULT` = ChangeMeAfterFirstLogin123!
  - `CAMP_NAME` = Founders Club
  - `BOT_NAME` = Rayda
  - `DATABASE_URL` = `file:./dev.db` (placeholder — will break runtime, see DB swap below)

### What's failing

Most recent Vercel build (deployment `BB4AZudaU`) is failing with:

```
error: The datasource property `url` is no longer supported in schema files.
       Move connection URLs for Migrate to `prisma.config.ts`
prisma/schema.prisma:11
10 | provider = "sqlite"
11 | url      = env("DATABASE_URL")
```

**But locally, schema.prisma does NOT have the `url` line** (verified — only `provider = "sqlite"`). The fix is in commit `ea93f6d` which IS on `origin/main`.

### Hypothesis

Either:
- Vercel webhook didn't fire properly when `ea93f6d` was pushed and it's re-deploying an older commit
- Build cache is serving stale source (unlikely for source files, but possible)
- Vercel is checking out the wrong ref

### What to try (in this order)

1. **Force a fresh deploy with empty commit** (most reliable):
   ```bash
   cd "/Users/gignovel/Documents/Claude/Projects/Girls Camp Focus"
   git commit --allow-empty -m "Trigger Vercel rebuild"
   git push
   ```

2. **If that fails, redeploy without cache from Vercel UI:**
   - Vercel → girls-camp-portal → Deployments
   - Click ⋯ on latest deployment → Redeploy → **UNCHECK "Use existing build cache"**

3. **If THAT fails, verify Vercel is on the right commit:**
   - Vercel deployment page shows source commit hash at top
   - It should say `ea93f6d` or newer
   - If it's still showing `ee74279`, the webhook is broken — go to Vercel project settings → Git → disconnect/reconnect GitHub

4. **Sanity check the GitHub state:**
   - https://github.com/sarahalk2001/girls-camp-portal/blob/main/portal/prisma/schema.prisma
   - Lines 9-11 should show ONLY: `datasource db { \n  provider = "sqlite" \n }` — no url line
   - If url is still there, the push didn't make it (re-apply locally and push again)

---

## After Vercel green: production DB swap (Turso)

`DATABASE_URL=file:./dev.db` won't actually work in Vercel's serverless functions — the filesystem is ephemeral, no writes persist. The build will succeed and `/login` will render (static), but any DB query (login submit, dashboard load) will fail.

### Recommended swap: Turso (libSQL / cloud SQLite)

Why Turso:
- Keeps `provider = "sqlite"` in Prisma — minimal schema changes
- Generous free tier (500 DBs, 9GB storage, 1B row reads/month)
- Edge-replicated, low latency for Kuwait users

### Steps (when ready)

1. Sign up at https://turso.tech, install CLI: `brew install tursodatabase/tap/turso`
2. Create DB: `turso db create girls-camp-portal`
3. Get URL: `turso db show girls-camp-portal --url`
4. Get token: `turso db tokens create girls-camp-portal`
5. Install adapter:
   ```bash
   cd portal
   npm install @libsql/client @prisma/adapter-libsql
   ```
6. Update `portal/src/lib/prisma.ts` to use the libsql adapter:
   ```ts
   import { PrismaClient } from "@prisma/client";
   import { PrismaLibSQL } from "@prisma/adapter-libsql";
   import { createClient } from "@libsql/client";

   const libsql = createClient({
     url: process.env.TURSO_DATABASE_URL!,
     authToken: process.env.TURSO_AUTH_TOKEN!,
   });
   const adapter = new PrismaLibSQL(libsql);
   export const prisma = new PrismaClient({ adapter });
   ```
7. Schema needs `previewFeatures = ["driverAdapters"]` in `generator client`
8. Update Vercel env vars: add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`; keep `DATABASE_URL` for local dev (file:./dev.db)
9. Push migration to Turso: `npx prisma migrate deploy` with Turso URL set
10. Seed Turso: run seed script with Turso URL pointing at production

Alternative DB if Turso has issues: Neon Postgres (requires changing `provider = "postgresql"` in schema — bigger lift).

---

## After deploy works: Phase 4 — Prompt Builder pattern

Per `BUILD.md` Phase 4 (and `BRIEF.md` section 6), the next dev work is the reusable Prompt Builder component that powers Days 1, 2, 4, 6, 7.

### Phase 4 file plan

```
portal/src/lib/prompt-builder/
├── types.ts                  # PromptStep, ChipOption, PromptTemplate types
└── configs/
    ├── day-1-ideas.ts        # ideation wizard (Day 1)
    ├── day-2-logo.ts         # logo studio (Day 2)
    ├── day-4-copy.ts         # headline gen (Day 4)
    ├── day-4-imagery.ts      # branded image (Day 4)
    ├── day-6-storyboard.ts   # 5-frame consistency (Day 6)
    └── day-7-ad.ts           # ad clip pair (Day 7)

portal/src/components/prompt-builder/
├── wizard.tsx                # step-by-step UI, chip/text/textarea/multi-chips
├── preview.tsx               # built prompt card + edit + copy & open buttons
└── upload.tsx                # drag-drop, image preview, save Artifact

portal/src/app/api/upload/route.ts  # POST handler: validates file, saves to /public/uploads/{girlId}/{day}/, returns URL
```

### Phase 4 behavior (BRIEF section 6, expanded)

1. **Wizard** — one question per screen. Step types: `chips` (single-choice), `multi-chips`, `text`, `textarea`, `color-picker`. Progress indicator at top. Next/Back. Validation per step. Rayda copy on every step.
2. **Preview** — shows the built prompt in a card. Toggle to edit. "Copy & open Gemini" button → copies to clipboard + opens new tab. (Gemini accepts `?q=` for prompt pre-fill; Pollinations + Higgsfield don't, so it's clipboard-only there.)
3. **Upload** — drag-drop or click. Image preview before submit. Validates type + size. POST to `/api/upload`. Saves to filesystem (`/public/uploads/{girlId}/{day}/{filename}`) for now — Phase 9 swaps to durable storage. Creates `Artifact` row.
4. **PromptHistory** — every prompt built saves a row (used in brand book + "girls wrote 4,500 AI prompts at this camp" marketing line).

### What to read before starting Phase 4

- `BRIEF.md` §6 — Prompt Builder pattern with full Day 2 example config
- `BUILD.md` Phase 4 — task-by-task list
- `content/RAYDA_VOICE.md` — bot voice for wizard step prompts, encouragements, error states

### Verification step for Phase 4

Build a throwaway test config, wire up `/day/1` to use the wizard, run through it end-to-end:
- All step types work
- Prompt preview shows the built prompt
- Copy button copies to clipboard
- Upload accepts file, shows preview, saves Artifact row

Once that passes, Phase 5 (Day 1 full Idea Funnel) is mostly wiring up the actual Day 1 config + content.

---

## Timeline (from TIMELINE.md)

- **May 13** ✓ Rayda voice doc drafted
- **May 14** (today) — Day 1 + Day 2 content drafts (Cowork is handling content; not your job)
- **May 17-21** — Phase 4 + remaining content
- **May 25** 🎯 — CONTENT LOCK
- **May 26-30** — Eid al-Adha break (TBC with Reem)
- **Jun 1-4** — Phase 5 (Day 1 e2e) + Phase 6 polish
- **Jun 7-11** — Phase 7 (Days 2-9) + Phase 8 admin + Phase 9 hardening
- **Jun 11** 🎯 — WEBSITE LOCK
- **Jun 13/20/27, Jul 4** — Training Saturdays
- **Jul 2** 🎯 — TRAINING LOCK
- **Jul 5** 🚀 — Camp Day 0

---

## Working agreement with Sarah

- Follow `CLAUDE.md` rules — they encode locked decisions
- BUILD.md phases in order; don't skip
- Plan before code on any multi-file change; wait for approval
- Commit after each meaningful change with `Phase N: <what>` format
- Don't edit `.env` directly (update `.env.example` and tell her)
- Simple over clever — camp tool, not portfolio piece

---

## Immediate next actions for Claude Code

1. ✅ Read `CLAUDE.md`, `BRIEF.md`, `TIMELINE.md`, `content/RAYDA_VOICE.md`, `content/DESIGN.md`, `mockup-v2.html` (open in browser), and this HANDOFF.md
2. ⏳ **Schema migration: Girl displayId** — add `displayId Int @unique @default(autoincrement())` to Girl model, regenerate migration, update seed to log the displayIds for test girls
3. ⏳ **Auth refactor** — `loginGirl` server action looks up by `displayId` not memberCode. Update login form input (label/placeholder change).
4. ⏳ **Push the empty commit to unstick Vercel** (commands in "What to try" §1) — or include the schema/auth changes in the same commit if simpler
5. ⏳ Watch Vercel deploy. If it goes green, share the production URL with Sarah and confirm `/login` page renders.
6. ⏳ **Visual refresh in code** — pull tokens from `content/DESIGN.md` (refreshed) and `mockup-v2.html`. Update `globals.css` with the new palette. Restyle login + dashboard to match the v2 chunky+layered aesthetic. This is a one-pass restyle BEFORE Phase 4 starts — getting the visual language locked early means Phase 4 components inherit it.
7. ⏳ Plan Phase 4 file structure (the prompt-builder layout in this doc is a starting point — refine if you see issues). Show plan, wait for Sarah's approval before writing code.
8. ⏳ Set Turso swap as a follow-up task — not blocking Phase 4 dev.

That's it. Welcome to the project.
