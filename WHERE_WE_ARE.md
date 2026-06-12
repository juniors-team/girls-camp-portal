# WHERE WE ARE — Girls Camp Portal

_Last updated: 2026-06-04. Read this first when opening a fresh session._

## What this is
The **Girls Camp Portal** — a web app for Coded Juniors' Girls Camp in Kuwait (ages 8–13).
Girls spend 9 days building a real brand; each "Day" is a guided builder in the app.

## Location & stack
- **Repo root:** `/Users/gignovel/Documents/Development/Girls Camp Focus/`
  (moved here 2026-06-04 from `~/Documents/Claude/Projects/` — old path is dead)
- **App:** `portal/` — Next.js 16 (App Router) + React + TypeScript
- **DB:** **Supabase Postgres + Supabase Storage** via Prisma
  (migrated off Turso/libSQL in commit `915e4bc` — Supabase is the live DB now)
- **Auth:** squad-code → tap-your-name login flow (`/login` → `/login/select`)

## GitHub
- **Remote:** `origin` → https://github.com/sarahalk2001/girls-camp-portal (private)
- **`gh` CLI:** logged in as `sarahalk2001`
- **Working rule:** never push to `main` without explicit OK. Branch + push branches freely.

## Git state (as of this writing)
- `main` is at `f038eed` ("Day 1 + Day 2 builder, age picker, Rayda character, moodboard revamp"), in sync with origin.
- **Active branch: `day-3-builder`** (pushed) — holds the in-flight Day 2 refactor + new Day 3 builder.
  Commit `1d9e80e`. Not yet merged to `main` (waiting on Day 3 verification).

## What's in flight — Day 3 "Build the Foundation"
New route `portal/src/app/(app)/day/3/` (page.tsx, view.tsx, actions.ts, day3.css).
Every girl gets a **fixed 3-page landing site** (Home · Brand Story · kind-specific page — no
format pick). Her **brand kind** (`product · service · app · community`) is **auto-filled from Day 1's
`worldDump.brandKind`** — a picker shows only if Day 1 left it blank. She then builds a **wireframe**
of the Home page sections (drag-and-drop, @dnd-kit) → gets a **3-page Google Stitch prompt** copied to
clipboard. Locked state has ✎ Edit / ↺ Start over.
Supporting code: `src/lib/day-3-types.ts`, `src/lib/prompt-builder/build-context.ts`,
`src/components/wireframe-builder/`.
Spec: `content/DAY_3_PRD.md` — **§0 there records what actually shipped (the build simplified the
original spec); §1–16 are the original draft.** Also drafted: `content/DAY_4_PRD.md`, `DAY_5_PRD.md`, `STAGE_3_PRD.md`.

## Health
- `npx tsc --noEmit` → passes ✅
- `npm run build` (from `portal/`) → clean ✅, all 12 routes generate, `/day/3` present.

## Suggested next steps
1. **Verify Day 3 end-to-end in the browser** — run the wireframe builder, confirm save +
   Stitch-prompt-copy actually work (PRD §2 is the checklist).
2. If solid, **merge `day-3-builder` → `main`** (ask first) and tag a checkpoint.
3. **Day 4** — "Ship it via Replit" (PRD drafted, not built).

## Day timeline (camp = 9 days)
Day 0 kit/photo · Day 1 Ideation ✓ · Day 2 Brand Story ✓ · **Day 3 Foundation (in progress)** ·
Day 4 Ship it · Day 5 Polish · Days 6–9 Marketing & beyond. Camp launches **Jul 5**.

## Docs worth reading
`CLAUDE.md` (rules/locked decisions) · `content/DAY_3_PRD.md` (current build) ·
`content/RAYDA_VOICE.md` (bot voice) · `HANDOFF.md` / `BUILD.md` (older but wider context — some parts stale).
