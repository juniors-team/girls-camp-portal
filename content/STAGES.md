# Stage architecture — the post-login UX

**Status:** Locked May 14, 2026 (supersedes day-based main dashboard)
**Owner:** Sarah

The girls' founder journey is structured as **6 stages**, not 10 days. Days are still where work happens, but stages are the **mental model** the girl sees, navigates, and feels progress through. The main "after login" screen is a stage path — a visual map of her journey, with boxes that unlock as she advances.

---

## The 6 stages

> **Updated July 28, 2026 — Brand Story is now 2 days.** Day 2 = the look (moodboard + 2D logo); Day 3 = "Make It 3D" (logo → 3D model via Meshy). Production shifted to Days 4–6, Marketing to Days 7–8, and the old standalone Pitch day merged into Day 9 (Launch). Net map: 1·Ideation (1) · 2·Brand Story (2,3) · 3·Production (4,5,6) · 4·Marketing (7,8) · 5·Demo (9). The table below is the ORIGINAL spec, kept for history.

| # | Stage name | Days | What happens | Stage color |
|---|---|---|---|---|
| 1 | **Ideation** | Day 1 | Find your spark. Pick your brand idea. | Pink soft |
| 2 | **Brand Story** | Day 2 | Logo + colors + brand voice. Your brand gets a face. | Yellow |
| 3 | **Production** | Days 3, 4, 5 | Build the website / app. Format → skeleton → content → polish. | Sky |
| 4 | **Marketing** | Days 6, 7 | Storyboard + image gen + video gen + audio gen + ad. | Coral |
| 5 | **Pitch** | Day 8 | Pitch deck + booth setup + visual representation. | Mint |
| 6 | **Demo** | Day 9 | Launch Day. Live booth. Show the world what you made. | Coral deep (hero) |

Stage colors map to the section bg behind the stage box on the journey map. Same colors land on the day pages inside each stage — keeps the visual journey coherent.

---

## The "stages journey" main page

This is what a girl sees right after she logs in with her ID. It replaces the previous "today's mission card + day-progress bar" dashboard.

### Layout

```
┌─────────────────────────────────────────────────────────────┐
│  TOP BAR — coral wordmark + identity pill                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│   [Rayda speech bubble — stage-aware greeting]              │
│                                                              │
│   YOUR FOUNDER JOURNEY                                       │
│                                                              │
│   ╭──────────╮     ╭──────────╮     ╭──────────╮            │
│   │ STAGE 1  │ ─── │ STAGE 2  │ ─── │ STAGE 3  │            │
│   │ Ideation │     │  Brand   │     │Production│            │
│   │  Day 1   │     │  Story   │     │ 3 · 4 · 5│            │
│   │   ✓ DONE │     │  Day 2   │     │  LOCKED  │            │
│   ╰──────────╯     │   NOW →  │     ╰──────────╯            │
│                    ╰──────────╯                              │
│                                                              │
│        ╭──────────╮     ╭──────────╮     ╭──────────╮       │
│        │ STAGE 4  │ ─── │ STAGE 5  │ ─── │ STAGE 6  │       │
│        │Marketing │     │  Pitch   │     │   Demo   │       │
│        │  6 · 7   │     │  Day 8   │     │  Day 9   │       │
│        │  LOCKED  │     │  LOCKED  │     │  LOCKED  │       │
│        ╰──────────╯     ╰──────────╯     ╰──────────╯       │
│                                                              │
│   [Brand snapshot card — Soft Bloom]                         │
│                                                              │
│   [Progress: 1 of 6 stages complete]                         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Each stage box

- **Stage number** in serif italic accent ("1", "2", "3"...)
- **Stage name** in Fraunces (Ideation, Brand Story, Production, Marketing, Pitch, Demo)
- **Day pill** showing the day(s) inside ("Day 1", "Days 3·4·5", etc.)
- **State badge** — DONE (mint check) · NOW (yellow pulse) · LOCKED (gray)
- **Chunky box** — 2px charcoal border, offset shadow, stage's bg color
- **Connector line** — dashed charcoal between adjacent stages on the path

### Behavior

- Click a DONE or NOW stage → open the **stage page** (which routes to the next-uncompleted day in that stage)
- Click a LOCKED stage → micro-shake animation + Rayda speech bubble: "That one's locked, founder. Finish [previous stage] first."

### Rayda's greeting on the journey map

Rayda speaks to the stage she's currently in:

| Current stage | Greeting |
|---|---|
| 1 | "Hey founder. Day 1's the spark. Let's find your idea." |
| 2 | "Day 1 in the bag. Your brand gets a face today." |
| 3 | "Brand identity locked. Time to build the thing." |
| 4 | "Your brand's real. Now we tell the world." |
| 5 | "Almost there. Today we lock the pitch." |
| 6 | "Launch Day, founder. You walk in. You walk out a brand." |
| all done | "Khalas — you made it. Six stages, one founder." |

---

## Routing implications

### Old routing (day-based)
- `/dashboard` — today's mission + brand snapshot + 10-day progress
- `/day/[n]` — Day N flow (n = 0-9)

### New routing (stage-based)
- `/dashboard` — **stages journey map** (the new hero)
- `/stage/[s]` — opens stage S; for single-day stages goes straight to that day, for multi-day stages shows day breakdown then opens current day
- `/day/[n]` — still exists, still does Hook → Context → Build → Share → Reflect for one day; returns to `/stage/[s]` on completion

### Mapping helper

```typescript
const STAGE_BY_DAY: Record<number, number> = {
  0: 0,  // Day 0 = "The Drop" (pre-stage, photo capture + tote)
  1: 1,
  2: 2,
  3: 3, 4: 3, 5: 3,
  6: 4, 7: 4,
  8: 5,
  9: 6,
};

const DAYS_BY_STAGE: Record<number, number[]> = {
  0: [0],
  1: [1],
  2: [2],
  3: [3, 4, 5],
  4: [6, 7],
  5: [8],
  6: [9],
};

const STAGE_NAMES: Record<number, string> = {
  0: "The Drop",
  1: "Ideation",
  2: "Brand Story",
  3: "Production",
  4: "Marketing",
  5: "Pitch",
  6: "Demo",
};

const STAGE_COLORS: Record<number, string> = {
  0: "cream-deep",
  1: "pink-soft",
  2: "yellow",
  3: "sky",
  4: "coral",
  5: "mint",
  6: "coral",  // hero treatment
};
```

### Stage status (derived from DayProgress)

```typescript
function getStageStatus(stage: number, dayProgress: DayProgress[]) {
  const days = DAYS_BY_STAGE[stage];
  const statuses = days.map(d =>
    dayProgress.find(p => p.day === d)?.status ?? "NOT_STARTED"
  );
  if (statuses.every(s => s === "COMPLETED")) return "completed";
  if (statuses.some(s => s !== "NOT_STARTED")) return "in_progress";
  // Available if previous stage is completed (or this is stage 0/1)
  if (stage <= 1) return "available";
  const prevDays = DAYS_BY_STAGE[stage - 1];
  const prevDone = prevDays.every(d =>
    dayProgress.find(p => p.day === d)?.status === "COMPLETED"
  );
  return prevDone ? "available" : "locked";
}
```

No schema change needed — `DayProgress` rows already track every day. Stages are derived.

---

## All pages we need (updated)

| Route | Purpose | Status |
|---|---|---|
| `/login` | Girl login with ID | ✓ Built |
| `/admin/login` | Admin login | ✓ Built |
| `/dashboard` | **Stages journey map** (was today's mission) | 🔄 Redesign needed |
| `/stage/[s]` | Stage detail / day picker for multi-day stages | 🆕 New page |
| `/day/[n]` | Day N flow (Hook/Context/Build/Share/Reflect) | ✓ Shell built, content TBD |
| `/day/[n]/prompt` | Prompt builder wizard inside a day | 🆕 Phase 4 |
| `/brand` | Full brand kit page (accumulates artifacts) | 🆕 Phase 7 |
| `/artifacts` | Gallery of everything she made | 🆕 Phase 8 |
| `/profile` | Her photo + identity + bio | 🆕 Phase 8 |
| `/admin` | Admin dashboard | ✓ Placeholder |
| `/admin/squad/[id]` | Squad detail | 🆕 Phase 8 |
| `/admin/girl/[id]` | Single girl detail + override actions | 🆕 Phase 8 |
| `/admin/import` | CSV import for new period | 🆕 Phase 8 |
| `/admin/export/logos` | 3D print queue zip | 🆕 Phase 8 |
| `/admin/export/brand-books` | Per-girl PDF/markdown export | 🆕 Phase 8 |

---

## Timeline implication

The internal portal build + slides + content timeline I wrote earlier **moves by stage, not by day**. Each "deadline" is a stage rolling up its days.

### Content deadlines, restated by stage

| Stage | Days inside | Content deadline (drafts) |
|---|---|---|
| 1 · Ideation | Day 1 | Thu May 14 |
| 2 · Brand Story | Day 2 | Thu May 14 |
| 3 · Production | Days 3, 4, 5 | Sun May 17 → Mon May 18 |
| 4 · Marketing | Days 6, 7 | Tue May 19 |
| 5 · Pitch | Day 8 | Wed May 20 |
| 6 · Demo | Day 9 | Wed May 20 |

### Build deadlines, restated by stage (post-Eid)

| Stage | Build window | Notes |
|---|---|---|
| Stages journey map (dashboard) | Sun May 31 - Mon Jun 1 | New design from Claude Design + Claude Code build |
| Stage 1 · Ideation | Mon Jun 1 | Full Day 1 e2e |
| Stage 2 · Brand Story | Wed Jun 3 | Full Day 2 e2e |
| Stage 3 · Production | Thu Jun 4 - Mon Jun 8 | 3 days in one stage — longest |
| Stage 4 · Marketing | Tue Jun 9 - Wed Jun 10 | 2 days |
| Stage 5 · Pitch | Wed Jun 10 PM | Day 8 |
| Stage 6 · Demo | Thu Jun 11 | Day 9 |
| 🎯 Website lock | **Thu Jun 11** | All 6 stages playable e2e |

### Training Saturdays speak in stages too

- Sat Jun 13: "See it" — walk all 6 stages with squad leads
- Sat Jun 20: "Drive it" — each lead drives a test girl through Stages 1+2
- Sat Jun 27: "Run it" — mock camp covering Stages 1 → 3
- Sat Jul 4: "Launch it" — final dress rehearsal, Day 0 logistics

---

## Claude Design prompt — generate the stages journey screen

Paste this into a new Claude Design prototype (name: `Stages Journey — main dashboard`):

```
Design the main "stages journey" dashboard for Founders Club portal.
This is what a girl sees right after logging in with her ID.

Layout:
- Top bar: coral background, white serif wordmark "Founders Club"
  (italic "Club" in yellow), identity pill on right ("ID 045 ·
  Amber-01 · Layan")
- Main content area on cream bg:
  - Rayda speech bubble at top with stage-aware greeting
  - "Your founder journey" small uppercase eyebrow
  - 6 stage boxes arranged in a journey path — 3 boxes per row,
    connected by dashed charcoal lines
  - Each stage box:
    - 2px charcoal border, 4px offset charcoal shadow
    - Background = stage color (Stage 1: pink-soft, Stage 2: yellow,
      Stage 3: sky, Stage 4: coral, Stage 5: mint, Stage 6: coral hero)
    - Stage number in serif italic top-left (1, 2, 3...)
    - Stage name in serif (Ideation, Brand Story, Production,
      Marketing, Pitch, Demo)
    - Day pill underneath ("Day 1", "Days 3·4·5", "Day 9")
    - State badge bottom-right (mint ✓ DONE · yellow NOW · charcoal LOCKED)
    - Hover lift: shadow grows + 1px translate
  - Brand snapshot card below the journey (pink-soft bg, brand logo
    + name + tagline)
  - "1 of 6 stages complete" progress text at bottom

State to show: Stage 1 DONE, Stage 2 NOW, Stages 3-6 LOCKED.

Brand: saturated v2 design system (cream + coral + pink-soft + yellow
+ sky + mint + charcoal). Fraunces serif headings with italic accents.
Inter body. Pill buttons, chunky borders, offset shadows everywhere.
Sentence case. Rayda voice for any copy.
```

---

*Stages spec v1 — Sarah + Cowork, May 14, 2026*
