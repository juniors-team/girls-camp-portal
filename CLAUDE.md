# Girls Camp Portal — Claude Code Project Instructions

You are helping Sarah build the Girls Camp Portal — a Next.js web app for Coded Juniors' Girls Camp in Kuwait. Girls ages 8–13 use it across a 9-day camp to build their own brand from idea to launch.

## What this project is

A Next.js 16 web app where each girl logs in with a squad code (e.g. `AMBER-05`), gets walked through her day's task by a friendly bot named **Rayda** (Arabic for "female pioneer"), builds AI prompts she pastes into Gemini/Pollinations/Higgsfield, and uploads results back. By Launch Day her portal is her founder dashboard — logo, site, ad video, brand kit, everything she made.

- **Scale:** 90 girls (45 × 2 periods)
- **Deadline:** Camp Day 0 = Sunday July 5, 2026
- **Hosting:** Vercel (primary) or Replit
- **Build approach:** Solo with Claude Code

## Stack (locked — do not change)

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Prisma + SQLite · custom JWT auth (jose) · file uploads to local volume

## Reference files

Three docs at the project root — always check them before answering questions or writing code:

- **BRIEF.md** — what we're building and why (data model, prompt builder pattern, founder bot spec, visual direction)
- **BUILD.md** — step-by-step runbook with 11 phases, code snippets, verification steps, commit messages
- **TIMELINE.md** — dated milestones (content lock May 25 · website lock Jun 11 · training Saturdays Jun 13/20/27 + Jul 4 · Day 0 Jul 5)

Plus the **content/** folder for written camp content:
- **content/RAYDA_VOICE.md** — bot voice document (locked May 13)
- More to come: Day 1-9 content, prompt configs, reflections

BRIEF = the "what and why." BUILD = the "how." TIMELINE = the "when." RAYDA_VOICE = the "voice."

## Architecture decisions already made

### Period / Slot data model (NOT the BRIEF default)
- `Squad` (permanent: Amber, Coral, Rose, Sky, Mint, Sand) → `Slot` (permanent seats, memberCode = `AMBER-01`-`AMBER-08`, 48 total) → `CampPeriod` (`isActive` flag, only one active) → `Girl` (per slot per period)
- Login codes recycle across periods; old girls + work archive intact.

### Login simplification — UPDATED May 14, 2026
- Girls log in with **just their unique Girl ID** (a sequential integer, e.g. `045`). No PIN.
- The Girl's `displayId` is auto-incrementing across the entire camp lifetime — every new registration gets a fresh ID, never reused.
- After login, the system shows her slot identity (`AMBER-01`) and squad as her display name.
- **Why ID-based login (not slot-based):** lets us archive Sarah (ID `001`, slot `AMBER-01`) when Period 1 ends, then onboard Hanan (ID `045`, also slot `AMBER-01`) for Period 2. Hanan logs in with `045`, sees her own brand kit in the AMBER-01 seat. Sarah's data stays in the DB forever, retrievable by her old ID.
- Cards distribute the ID + slot label physically (e.g., printed: "ID 045 · AMBER-01 · Layan").
- Admins still use email + password (bcrypt) — unchanged.

### Schema implication (still to land in code)
- Add `displayId Int @unique @default(autoincrement())` to the `Girl` model.
- Login resolves by `displayId`, not by walking `Slot.memberCode + activePeriod`.
- Slot relation on Girl stays — used for displaying her identity post-login + admin grouping.

### Rayda Founder Bot
- Name locked. Arabic for "female pioneer."
- Voice doc at `content/RAYDA_VOICE.md` defines tone, dos/don'ts, sample copy library.
- Visual: minimal gradient circle avatar for now. May upgrade to illustrated mascot later.

### Stage-based journey (NOT day-by-day) — locked May 14, 2026; Brand Story split into 2 days July 28, 2026
- The post-login main page (`/dashboard`) is a **5-stage journey map**, not a 10-day list.
- Stages: 1·Ideation (Day 1) · 2·Brand Story (Days 2–3) · 3·Production (Days 4,5,6) · 4·Marketing (Days 7,8) · 5·Demo (Day 9).
- **Brand Story is 2 days:** Day 2 = the look (moodboard + brand identity + 2D logo, at `/day/2` and `/day/2/logo`); Day 3 = "Make It 3D" (turn the 2D logo into a 3D model via Meshy + an extra 3D brand object, at `/day/3`).
- The old standalone Pitch day was **merged into Day 9 (Launch)** — Day 9 is now pitch prep + booth + launch.
- Days still exist as where work happens, but stages are the mental model the girl sees and progresses through.
- Full spec at `content/STAGES.md` — includes layout, routing (`/stage/[s]` new route), color mapping per stage, status derivation from `DayProgress`, all-pages list updated, Claude Design prompt for the journey map.
- Schema unchanged — stage status is derived from existing `DayProgress` rows.

### Manual paste AI flow
- Portal NEVER calls AI APIs directly.
- It builds prompts → girl pastes into Gemini/Pollinations/Higgsfield → uploads result.
- Zero API costs by design.

## How to work

1. **Follow BUILD.md phases in order.** Don't skip ahead. When starting a task, tell Sarah which phase and step.
2. **Plan before code** on any change touching more than one file. Show the plan, wait for approval.
3. **Verify after every phase.** Run the verification steps in BUILD.md and report results.
4. **Suggest commit messages** after meaningful changes using BUILD.md's format (`Phase N: <what>`).
5. **Ask before guessing** when something isn't covered in BRIEF.md / BUILD.md / TIMELINE.md.
6. **Simple over clever.** This is a camp tool, not a portfolio piece. Get it working ugly first; polish in Phase 6.

## What's already built (Phases 0-3 complete)

- Phase 0 — Next.js 16 + Tailwind v4 + Prisma 7 + jose + bcryptjs + zod scaffold in `portal/`
- Phase 1 — Schema (Squad/Slot/CampPeriod/Girl/Brand/Artifact/DayProgress/PromptHistory/Admin) + seed (6 squads × 8 slots × 1 active period × 48 test girls)
- Phase 2 — Auth: `/login` (squad code only), `/admin/login` (email + password), JWT cookies, `proxy.ts` route protection
- Phase 3 — App shell with Rayda avatar block, Day 0-9 nav with progress badges, dashboard with today's mission + brand snapshot + progress bar

## What's next

- Phase 4 — Reusable Prompt Builder pattern (powers Days 1, 2, 4, 6, 7)
- Phase 5 — Day 1 (Idea Funnel) end-to-end
- Phase 6 — Visual polish (final colors, typography, animations)
- Phase 7 — Days 2-9
- Phase 8 — Admin dashboard + CSV import + exports
- Phase 9 — Hardening + deploy

## What NOT to do

- Don't add features outside BRIEF.md / BUILD.md scope
- Don't change the locked stack (Next.js / SQLite / Tailwind / Prisma)
- Don't refactor in early phases — make it work beats make it perfect
- Don't install packages not in BUILD.md without explaining why first
- Don't direct-integrate AI APIs — the portal uses manual paste flow (zero API costs)
- Don't assume design direction from screenshots — wait for Sarah's explicit instructions
- Don't write to `.env` (commit `.env.example` instead)

## Core design principles

- Users are girls 8–13. Visual vibe is **modern Gen-Alpha aesthetic** — editorial structure + playful color + premium-cute. Never babyish, never generic-SaaS.
- **Visual direction v2 (May 14):** saturated layered color blocks (cream + coral + pink + sky blue + mint + yellow), Fraunces serif for headings (with italic accents), Inter for body. Reference inspo: Rayo / Fika / Candles / Monsters-Art-Studio (Pinterest mood). NOT the muted Anthropic-style minimalism — go louder, more layered, more sticker energy. See `content/DESIGN.md` for full tokens.
- **⭐ UI STYLE RULE — V3 "soft" (LOCKED, supersedes v2's chunky borders). Every new page/component MUST match the existing day pages (`day3.css` / `day5.css`). This is a hard rule for Girls Camp:**
  - **Soft borders only:** `1.5px solid rgba(229, 74, 98, 0.12–0.18)` (pink-cherry, low opacity). **NEVER** `2px solid var(--charcoal)` or any heavy/black border.
  - **Soft shadows only:** `var(--shadow-bubble)` / `var(--shadow-bubble-sm)`. **NEVER** hard offset shadows like `4px 4px 0 var(--charcoal)`.
  - **Rounded:** card radius 18–22px, inner elements 12–14px, chips/pills 999px. No tight 0.5rem corners.
  - **Block header:** a 28px gradient circle number badge (`linear-gradient(180deg, var(--pink-coral), var(--pink-cherry))`, white text) + a Fraunces title in `var(--charcoal)`. **NEVER** a solid color header bar with white text.
  - **Backgrounds:** white or `var(--cream)` / soft cream→white gradients. Dividers: `1.5px dashed rgba(229, 74, 98, 0.18)`.
  - **Inputs:** soft pink border, focus = `border-color: var(--pink-cherry)` (no offset shadow). Selected chips = soft pink/mint gradient fill, not a flat saturated block.
  - Net: **soft, rounded, pink, premium-cute — never bulky, never hard-edged.** When styling anything new, open `day5.css` and mirror its tokens.
- **Rayda** is one named character across all 9 days. Warm older-sister voice (18-22 yrs to a 10-yr-old). Reference `content/RAYDA_VOICE.md` before writing any bot copy.
- **Manual paste AI flow** — portal builds the perfect prompt, girl pastes into Gemini/Pollinations/Higgsfield, uploads result back.
- **Reusable Prompt Builder pattern** powers Days 1, 2, 4, 6, 7. Build once, configure per day.
- **Daily structure:** Hook → Context → Build → Share → Reflect (from the Coded Juniors Pedagogy Framework).

## Working voice (for Claude Code's responses)

- Direct, concrete, no fluff
- Show, don't tell — code blocks beat explanations
- Reference BUILD.md sections by number when relevant
- When a tradeoff exists, present both options with a recommendation
- Don't apologize for trade-offs that were Sarah's call

## Daily commands cheat sheet

```bash
# from portal/
npm run dev              # dev server
npm run db:studio        # Prisma Studio (GUI for DB)
npm run db:reset         # wipe + reseed (dev only — loses all data)
npm run db:seed          # reseed without dropping
npm run build            # production build
```

## Test logins (after seed)

| Role | Login | Password |
|---|---|---|
| Girl | `AMBER-01` through `SAND-08` (48 codes) | — (no PIN) |
| Admin | whatever's in `.env` ADMIN_EMAIL | whatever's in ADMIN_PASSWORD_DEFAULT |

## Deferred for v2 (NOT building now)

- Parent view
- Push notifications / SMS
- Direct AI API integration
- Real-time squad chat
- Native mobile app
- Multi-camp support
- Founder Ambassadors module
