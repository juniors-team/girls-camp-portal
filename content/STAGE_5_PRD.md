# Stage 5 — Pitch · PRD

**Status:** Draft — Jun 14, 2026 (Sarah + Cowork)
**Stage color:** Mint · **Day:** 8 · **Route:** `/day/8`
**Greeting:** "Almost there. Today we lock the pitch."

---

## 1. Why Stage 5 exists

Everything is made. The brand, the site, the ad — all built across Stages 1–4.
Stage 5 is the **finalize-and-rehearse** day. Nothing new gets generated; the
girl turns "I made it" into "I can show it." It is deliberately **light** — a
breather before Demo Day that builds confidence, not output.

This is *not* a manual-paste AI day. There is no prompt builder, no upload, no
artifact. Just recap, practice, and a readiness check.

---

## 2. The girl's experience (`/day/8` — "Stage It")

Three blocks, top to bottom:

### Block 1 · Your pitch (recap)
- Read-only display of the **5 pitch bullets + tagline** she wrote on Day 5
  (`Brand.pitchBullets`, `Brand.tagline`). Shown on a mint recap card with her
  brand name, each bullet under its beat label (Hook · What · Who · Why · Ask).
- If she never wrote a pitch (no bullets), show a gentle prompt linking to
  `/day/5` instead of a blank card. (Shouldn't happen — Stage 3 completes before
  Stage 5 unlocks — but handled defensively.)

### Block 2 · Say it out loud (practice)
- **Practice timer** — a stopwatch against the 90-second target. Start / pause /
  reset. Turns pink + "Over 90s — trim a beat." when she runs long.
- **Practice recorder** — records her voice in-browser (MediaRecorder) so she
  can play it back and hear her tone. **Practice-only: never uploaded or saved.**
  The clip lives in memory and is gone on refresh (kid-privacy + "completely
  light"). Graceful fallback if mic permission is denied.

### Block 3 · Ready for Demo Day (prep checklist)
- A two-group readiness checklist she ticks item by item. Persisted to
  `Brand.demoChecklist` (debounced).
  - **Your pitch:** know it by heart · said it out loud 3× · fits in 90s
  - **Your booth:** shadow box built · scrapbook pages done · 3D model in place ·
    name + tagline on the table · everything packed for tomorrow
- The booth items map to the physical Day 8 craft (shadow box + scrapbooking
  around their printed 3D model). The portal guides/tracks; the building is
  offline.

### Submit
- "Finish Stage 5 →". Gate is light: the **3 pitch boxes** must be checked
  (know it · say it · time it). Booth items stay optional — the physical build
  may finish later. On submit: Day 8 → COMPLETED, confetti `Celebration`
  ("Stage 5 — done."), Stage 5 turns done on the journey map.

---

## 3. Data model

No new tables. One new column:

```prisma
demoChecklist Json?  // string[] of checked prep-item keys — Day 8
```

- Persisted on `Brand`, consistent with how every prior day stores its state.
- Stores only valid, de-duped item keys; unknown keys are stripped on hydrate
  and on save (server-side), so renaming/removing an item never leaves orphans.
- **Migration:** Postgres/Supabase via `prisma db push` (no migrations folder in
  this repo). Run once before Day 8 is used in any environment.

`pitchBullets` + `tagline` already exist (written Day 5) — read-only here.

---

## 4. Files

| File | Role |
|---|---|
| `src/lib/day-8-types.ts` | Checklist groups/keys, 90s target, hydrate + ready helpers, `formatClock` |
| `src/app/(app)/day/8/page.tsx` | Server: session, gates, load pitch + checklist |
| `src/app/(app)/day/8/view.tsx` | Client: recap, `PracticeTimer`, `PracticeRecorder`, checklist, submit |
| `src/app/(app)/day/8/actions.ts` | `saveDemoChecklistAction`, `submitDay8Action`, `editDay8Action` |
| `src/app/(app)/day/8/day8.css` | V3 soft styling, mint-accented |
| `prisma/schema.prisma` | `Brand.demoChecklist` column |

Reuses: `Celebration`, `StickerDeco`, `useRayda`, `PITCH_SLOTS` (Day 5 types),
`prompt-builder.css` (`v3-glossy`, `pb-locked-banner`). Routing/nav already
generic — `/stage/5` forwards to `/day/8`, day-nav already titles it "Stage It".

---

## 5. Gating

- Not signed in / not a girl → `/login`
- Day 0 not done → `/drop`
- Stage 5 locked (Stage 4 / Days 6–7 incomplete) → `/journey`

---

## 6. Out of scope for Stage 5

- Saving/uploading the practice recording (intentional — practice-only)
- Re-editing the pitch bullets here (that's Day 5; recap is read-only)
- Slide-deck / poster generation (not part of the locked Day 8 design)
- Day 9 (Demo) — separate stage

---

*Stage 5 PRD v1 — written alongside the build, Jun 14, 2026.*
